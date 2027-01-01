import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { defaults, search, type Timetable } from '../../src/domain/journeys'
import { loadSchedule, serviceDates } from '../../src/ui/loadSchedule'
import { compare } from '../../src/worker/plan'
import { showcase } from '../../fixtures/showcase'

const wed: Timetable = JSON.parse(readFileSync('public/data/rides.json','utf8'))
const sat: Timetable = JSON.parse(readFileSync('public/data/2027-01-16/rides.json','utf8'))
const saturday = {...showcase,serviceDate:sat.date}

it('shares only the verified station directory and refuses unsupported dates and mismatched plans',async()=>{
  expect(serviceDates).toEqual(['2027-01-13','2027-01-16'])
  expect(sat.stations).toEqual(wed.stations)
  expect(sat.origins).toEqual(wed.origins)
  await expect(loadSchedule('2027-01-14',new AbortController().signal,false)).rejects.toThrow(/Unsupported service date/)
  expect(()=>compare(wed,{sheet:saturday,options:defaults})).toThrow(/date/)
  expect(()=>compare(sat,{sheet:showcase,options:defaults})).toThrow(/date/)
  const result = compare(sat,{sheet:saturday,options:defaults})
  expect([result.before.fits,result.after.fits,result.after.known]).toEqual([8,9,16])
})

it('keeps Saturday no-service stations in scope but rejects unsupported origins',()=>{
  const report = search(sat,{...defaults,weights:{'place-SB-0189':1}},saturday)(1250)
  expect(report).toMatchObject({known:1,unknown:0,fits:0,results:[{state:'No eligible departure'}]})
  expect(()=>search(sat,defaults,{...saturday,originId:'place-north'})).toThrow(/Unsupported boarding station/)
})

it('honors Saturday train 6815 at both exact boundaries and retains 24:xx service-day times',()=>{
  const needham = {...defaults,weights:{'place-NB-0137':1},cutoff:1377}
  const query = search(sat,needham,saturday)
  expect(query(1333).results[0]).toMatchObject({state:'Tight',margin:0,trip:{first:{number:'6815',arr:82620}}})
  expect(query(1334).results[0]?.state).toBe('No eligible departure')
  expect(search(sat,{...needham,cutoff:1376},saturday)(1333).results[0]?.state).toBe('Misses deadline')
  const overnight = {...defaults,access:30,cutoff:1464,weights:{'place-NEC-2139':1}}
  expect(search(sat,overnight,saturday)(1380)).toMatchObject({
    fits:1,serviceDate:'2027-01-16',results:[{trip:{first:{number:'6519',dep:86580,arr:87840}}}],
  })
  expect(search(wed,overnight,showcase)(1380).fits).toBe(0)
})
