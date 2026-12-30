import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { showcase } from '../../fixtures/showcase'
import { boardingStations, defaults, destinations, search, type Timetable } from '../../src/domain/journeys'
import { compare } from '../../src/worker/plan'

const data: Timetable = JSON.parse(readFileSync('public/data/rides.json','utf8'))
const back = {...showcase, originId:'place-bbsta', hub:'Back Bay'}
const south = {...showcase, originId:'place-sstat', hub:'South Station'}

it('scopes selectable stations and rejects unsupported inputs without falling back to the example',()=>{
  expect(boardingStations(data).map(s=>s.name).sort()).toEqual(['Back Bay','Ruggles','South Station'])
  for(const sheet of [showcase,back,south]) {
    const ids = destinations(data,sheet.originId).map(d=>d.id)
    expect(ids).not.toContain(sheet.originId)
    expect(ids).toHaveLength(sheet===south?14:16)
  }
  expect(()=>search(data,defaults,{...south,originId:'place-north'})).toThrow(/station/)
  expect(()=>search(data,defaults,{...south,serviceDate:'2027-01-14'})).toThrow(/date/)
  expect(()=>search(data,{...defaults,weights:{'place-north':1}},south)).toThrow(/destination/)
  expect(()=>search(data,{...defaults,cutoff:1531},back)).toThrow(/deadline/)
  expect(()=>search(data,defaults,south)(1019)).toThrow(/release/)
  expect(()=>compare(data,{sheet:{...south,hub:'Ruggles'},options:defaults})).toThrow(/disagree/)
})

it('permits only Downtown Crossing transfers from Back Bay and direct Red trips from South Station',()=>{
  const options = {...defaults,weights:{'place-brntn':1}}
  const fromBack = search(data,options,back)(1250)
  const fromSouth = search(data,options,south)(1250)
  expect(fromBack.results[0]?.trip).toMatchObject({
    first:{trip:'79951506',origin:'70015',target:'70021'},
    last:{trip:'80151915',origin:'70077',arr:77820},minSec:204,slack:36,
  })
  expect(fromSouth.results[0]?.trip).toMatchObject({
    first:{trip:'80151914',origin:'70079',arr:77220},
  })
  expect(fromSouth.results[0]?.trip?.minSec).toBeUndefined()
  expect(fromSouth).toMatchObject({basis:'scheduled',serviceDate:'2027-01-13',known:1,unknown:0})
  expect(search(data,{...options,extra:1},back)(1250).results[0]?.trip?.last.trip).not.toBe('80151915')
})

it('distinguishes boarding stops on the same train and honors exact release and cutoff boundaries',()=>{
  const options = {...defaults,weights:{'place-SB-0189':1},cutoff:1299}
  for(const [sheet,minute,platform] of [[south,1250,'NEC-2287'],[back,1255,'NEC-2276-01'],
    [showcase,1258,'NEC-2265-01']] as const) {
    const query = search(data,options,sheet)
    expect(query(minute).results[0]).toMatchObject({state:'Tight',margin:0,
      trip:{first:{number:'6329',origin:platform,arr:77940}}})
    expect(query(minute+1).fits).toBe(0)
    expect(search(data,{...options,cutoff:1298},sheet)(minute).fits).toBe(0)
  }
})

it('routes the agenda comparison using the supplied origin, release and destination set',()=>{
  for(const [sheet,before,after,total] of [[showcase,9,13,16],[back,9,13,16],[south,7,11,14]] as const) {
    const plan = compare(data,{sheet,options:defaults})
    expect([plan.before.fits,plan.after.fits,plan.after.known]).toEqual([before,after,total])
    expect(plan.after.origin.id).toBe(sheet.originId)
  }
  const options = {...defaults,weights:{'place-SB-0189':1}}
  const custom = {...south,startMin:1200,activities:[
    {id:'chat',title:'Mixer',durationMin:10,required:false},
    {id:'event',title:'Concert',durationMin:50,required:true},
  ]}
  const plan = compare(data,{sheet:custom,options})
  expect([plan.before.fits,plan.after.fits,plan.after.known]).toEqual([0,1,1])
  expect(compare(data,{sheet:{...custom,startMin:1201},options}).after.fits).toBe(0)
})
