import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { defaults, feasible, search, type Timetable } from '../../src/domain/journeys'

const source: Timetable = JSON.parse(readFileSync('public/data/rides.json','utf8'))
const query = search(source, defaults)
const station = (name: string, release: number, run = query) =>
  run(release).results.find(x => x.station.name === name)!
const checks = readFileSync('research/pilot-comparison.csv','utf8').trim().split(/\r?\n/).slice(1)
const hhmm = (sec: number) => new Date(sec * 1000).toISOString().slice(11,16)

describe('Wednesday rail benchmark', () => {
  it.each(checks.map(row => row.split(',')))('matches independent arrivals at %s', (name,a,b) => {
    const arrival = (t: number) => {
      const r = station(name!,t)
      return feasible(r) ? hhmm(r.trip!.last.arr) : 'miss'
    }
    expect([arrival(1280),arrival(1250)]).toEqual([a,b])
  })
  it('matches baseline, candidate and all delays from rides alone', () => {
    expect([1280,1250,1255,1260,1265].map(t=>query(t).fits)).toEqual([9,13,13,12,12])
    expect(query(1250).known).toBe(16)
    expect(station('Stoughton',1280).missed?.first.number).toBe('6329')
  })
  it.each([['Stoughton',1258],['Needham Heights',1278]] as const)('checks the inclusive boarding boundary for %s', (name,t) => {
    expect(station(name,t).margin).toBe(0)
    expect(station(name,t).state).toBe('Tight')
    expect(feasible(station(name,t+1))).toBe(false)
  })
  it('checks platform time to the second and reroutes after a missed transfer', () => {
    const get = (extra:number) => station('Braintree',1250, search(source,{...defaults,extra})).trip!
    const j = get(0)
    expect([j.first.trip,j.last.trip,j.minSec,j.slack]).toEqual(['79951507','80151916',204,276])
    expect(get(4).slack).toBe(36)
    expect(get(5).last.trip).not.toBe('80151916')
    expect(get(5).last.arr).toBeGreaterThan(j.last.arr)
  })
  it('distinguishes prohibited transfers and unavailable metadata', () => {
    const blocked = source.transfers.map(x=>({...x,minSec:null}))
    expect(station('Braintree',1250,search({...source,transfers:blocked},defaults)).state).toBe('No eligible departure')
    expect(station('Braintree',1250,search({...source,transfers:[]},defaults)).state).toBe('Unknown')
  })
  it('uses the earliest arrival across Ruggles platforms even if it leaves later', () => {
    const ride = station('Stoughton',1250).trip!.first
    const fast = {...ride, origin:'NEC-2265-03', trip:'express',dep:ride.dep+60, arr:ride.arr-60}
    const faster = search({...source,rides:[ride,fast]},defaults)
    expect(station('Stoughton',1250,faster).trip?.first.trip).toBe('express')
    expect(faster(1250).fits).toBe(1)
  })
  it('does not combine different Red branches or invent arrivals after cutoff', () => {
    const branch = source.rides.filter(r=>r.route!=='Red' || r.headsign==='Ashmont')
    expect(station('Braintree',1250,search({...source,rides:branch},defaults)).trip).toBeUndefined()
    expect(station('Stoughton',1250,search(source,{...defaults,cutoff:1298})).state).toBe('Misses deadline')
  })
  it('counts selected stations once, excludes unknowns and rejects invalid weights', () => {
    const id = 'place-brntn'
    const weights = {[id]:3}
    expect(search(source,{...defaults,weights})(1250)).toMatchObject({fits:3,known:3})
    expect(search({...source,transfers:[]},{...defaults,weights})(1250)).toMatchObject({unknown:3,known:0})
    for(const w of [0,-1,1.5]) expect(()=>search(source,{...defaults,weights:{[id]:w}})).toThrow()
    expect(()=>search(source,{...defaults,weights:{removed:1}})).toThrow()
  })
})
