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
  stations: Station[]
  rides: Ride[]
  transfers: Transfer[]
  paths: {route: string, points: number[][]}[]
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
export const destinations = (data: Timetable) =>
  data.stations.filter(s => s.id !== hub && s.id !== interchange)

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
function indexRoutes(data: Timetable, extra: number) {
  const byDest = new Map<string, Journey[]>()
  const platforms = data.stations.find(s => s.id === hub)?.children ?? []
  const red = data.rides.filter(r => r.route === 'Red').sort((a,b) => a.dep - b.dep)
  const missing = new Set<string>()
  function add(journey: Journey) {
    const id = journey.last.dest
    const list = byDest.get(id) ?? []
    list.push(journey)
    byDest.set(id, list)
  }
  for (const first of data.rides) {
    if (!platforms.includes(first.origin)) continue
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
  return destinations(data).map(station => {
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

export function search(data: Timetable, options: Options) {
  const {extra, access, weights, cutoff} = options
  const horizon = cutoff * 60
  const index = indexRoutes(data, extra)
  const cached = new Map<number,Report>()
  const selection = Object.keys(weights)
  for (const id of selection) {
    if (!index.some(row => row.station.id === id) ||
        !Number.isSafeInteger(weights[id]) || weights[id]! <= 0) throw Error('Invalid destination or count')
  }
  return (release: number): Report => {
    const prior = cached.get(release)
    if (prior) return prior
    const ready = (release + access) * 60
    const report: Report = {ready, results: [], fits: 0, known: 0, unknown: 0}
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
