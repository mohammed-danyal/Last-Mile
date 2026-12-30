export interface Station {
  id: string
  name: string
  xy: number[]
  children: string[]
}

export interface Ride {
  trip: string
  number: string
  headsign: string
  route: string
  origin: string
  target: string
  dest: string
  dep: number
  arr: number
  approximate: boolean
}

export interface Transfer {
  origin: string
  target: string
  fromTrip: string
  toTrip: string
  minSec: number | null
}

export interface Timetable {
  date: string
  origins: {id: string, destinations: string[]}[]
  stations: Station[]
  rides: Ride[]
  transfers: Transfer[]
  paths: {route: string, parent: string, points: number[][]}[]
}

export interface Options {
  access: number
  cutoff: number
  extra: number
  weights: Record<string, number>
}

export const defaults: Options = {access: 10, cutoff: 22 * 60 + 15, extra: 0, weights: {}}
export const hub = 'place-rugg'
export const interchange = 'place-dwnxg'
// D1 coverage for South Station includes direct Red and commuter rail only.
export const directOnly = (originId: string) => originId === 'place-sstat'
export interface JourneyContext {
  originId: string
  serviceDate: string
}

export function boardingStations(data: Timetable) {
  return data.stations.filter(s => data.origins.some(o => o.id === s.id))
}

export function destinations(data: Timetable, originId = hub) {
  const coverage = data.origins.find(o => o.id === originId)
  if (!coverage) throw RangeError('Unsupported boarding station')
  return data.stations.filter(s => coverage.destinations.includes(s.id))
}

export interface Journey {
  first: Ride
  last: Ride
  minSec?: number
  slack?: number
}

export interface Outcome {
  station: Station
  state: 'Fits' | 'Tight' | 'Misses deadline' | 'No eligible departure' | 'Unknown'
  trip?: Journey
  missed?: Journey
  margin?: number
  weight: number
}

export interface Report {
  origin: Station
  serviceDate: string
  basis: 'scheduled'
  ready: number
  results: Outcome[]
  fits: number
  known: number
  unknown: number
}

export function feasible(o: Outcome) {
  return o.state === 'Fits' || o.state === 'Tight'
}

function transferMinimum(rules: Transfer[], first: Ride, last: Ride) {
  const matches = rules.filter(r => r.origin === first.target && r.target === last.origin &&
    (!r.fromTrip || r.fromTrip === first.trip) && (!r.toTrip || r.toTrip === last.trip))
  const specificity = (r: Transfer) => Number(!!r.fromTrip) + Number(!!r.toTrip)
  return matches.sort((a, b) => specificity(b) - specificity(a))[0]?.minSec
}

function lowerBound<T>(rows: T[], threshold: number, value: (r: T) => number) {
  let a = 0, b = rows.length
  while (a < b) {
    const m = (a + b) >>> 1
    if (value(rows[m]!) < threshold) a = m + 1
    else b = m
  }
  return a
}

function rank(a: Journey, b: Journey) {
  return a.last.arr - b.last.arr ||
    Number(a.first !== a.last) - Number(b.first !== b.last) ||
    b.first.dep - a.first.dep || a.first.trip.localeCompare(b.first.trip) ||
    a.last.trip.localeCompare(b.last.trip)
}

// Each search instance is scoped to one frozen feed and one extra transfer buffer.
// Precompute the best arrival from each departure onward to allow overtaking.
function indexRoutes(data: Timetable, origin: Station, extra: number) {
  const byDest = new Map<string, Journey[]>()
  // South Station Red departures are direct rides, never transfer legs at Downtown Crossing.
  const changePlatforms = data.stations.find(s => s.id === interchange)?.children ?? []
  const red = data.rides.filter(r => r.route === 'Red' && changePlatforms.includes(r.origin))
    .sort((a,b) => a.dep - b.dep)
  const missing = new Set<string>()
  function add(journey: Journey) {
    const id = journey.last.dest
    const list = byDest.get(id) ?? []
    list.push(journey)
    byDest.set(id, list)
  }
  for (const first of data.rides) {
    if (!origin.children.includes(first.origin)) continue
    if (first.dest !== interchange) {
      add({first, last: first})
      continue
    }
    if (first.route !== 'Orange') continue
    for (let i = lowerBound(red, first.arr, r => r.dep); i < red.length; i++) {
      const last = red[i]!
      const minimum = transferMinimum(data.transfers, first, last)
      if (minimum === undefined) missing.add(last.dest)
      if (minimum == null) continue
      const minSec = minimum + extra * 60
      const slack = last.dep - first.arr - minSec
      if (slack >= 0) add({first, last, minSec, slack})
    }
  }
  return destinations(data, origin.id).map(station => {
    const all = byDest.get(station.id) ?? []
    all.sort((a,b) => a.first.dep - b.first.dep || rank(a,b))
    const best: Journey[] = []
    for (let i = all.length - 1; i >= 0; i--) {
      const next = best[i+1], here = all[i]!
      best[i] = next && rank(next, here) < 0 ? next : here
    }
    return {station, all, best, unknown: missing.has(station.id) || !station.children.length}
  })
}

// The original two-argument call remains the Ruggles reference fixture.
export function search(data: Timetable, options: Options,
  context: JourneyContext = {originId:hub, serviceDate:data.date}) {
  const origin = boardingStations(data).find(s=>s.id===context.originId)
  if (!origin?.children.length) throw RangeError('Unsupported boarding station')
  if (context.serviceDate!==data.date) throw RangeError('Unsupported service date')
  const {extra, access, weights, cutoff} = options
  if (!Number.isInteger(cutoff) || cutoff<1080 || cutoff>1530) throw RangeError('Unsupported arrival deadline')
  if (!Number.isInteger(access) || access<0 || access>30 || !Number.isInteger(extra) || extra<0 || extra>10)
    throw RangeError('Invalid boarding or transfer allowance')
  const horizon = cutoff * 60
  const index = indexRoutes(data, origin, extra)
  const cached = new Map<number,Report>()
  const selection = Object.keys(weights)
  for (const id of selection) {
    if (!index.some(row => row.station.id === id)) throw RangeError('Unsupported destination from '+origin.name)
    if (!Number.isSafeInteger(weights[id]) || weights[id]! <= 0) throw Error('Invalid destination count')
  }
  return (release: number): Report => {
    // Include the approved 15-minute overrun after the 23:00 booking limit.
    if (!Number.isInteger(release) || release<1020 || release>1395) throw RangeError('Unsupported release time')
    const prior = cached.get(release)
    if (prior) return prior
    const ready = (release + access) * 60
    const report: Report = {origin, serviceDate:data.date, basis:'scheduled',
      ready, results: [], fits: 0, known: 0, unknown: 0}
    for (const {station, all, best, unknown} of index) {
      const weight = selection.length ? weights[station.id] : 1
      if (weight === undefined) continue
      if (unknown) {
        report.unknown += weight
        report.results.push({station, state: 'Unknown', weight})
        continue
      }
      report.known += weight
      const next = (at: number) => lowerBound(all, at, j => j.first.dep)
      const start = next(ready), trip = best[start]
      const ok = !!trip && trip.last.arr <= horizon
      const later = best[next(ready + 300)]
      if (ok) report.fits += weight
      let missed: Journey | undefined
      if (!ok) {
        for (let i = start-1; i >= 0; i--) {
          const candidate = all[i]!
          if (missed && candidate.first.dep < missed.first.dep) break
          if (candidate.last.arr <= horizon) missed = candidate
        }
      }
      report.results.push({
        station, weight, trip, missed, margin: trip ? trip.first.dep - ready : undefined,
        state: !trip ? 'No eligible departure' : !ok ? 'Misses deadline'
          : later && later.last.arr <= horizon ? 'Fits' : 'Tight',
      })
    }
    cached.set(release, report)
    return report
  }
}

export type Search = ReturnType<typeof search>
