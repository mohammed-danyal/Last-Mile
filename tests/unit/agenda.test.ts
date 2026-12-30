import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { showcase } from '../../fixtures/showcase'
import { validate, finish, optimize } from '../../src/domain/agenda'
import { rowsFor, type RunSheet } from '../../src/domain/runSheet'
import { search, defaults } from '../../src/domain/journeys'
import { compare } from '../../src/worker/plan'
const data = JSON.parse(readFileSync('public/data/rides.json','utf8'))
const query = search(data,defaults)
const modified = (edits: Partial<RunSheet['activities'][number]>[]) =>
  ({...showcase, activities:showcase.activities.map((a,i)=>({...a,...edits[i]}))})

it('chooses the only improving order of the two hand-listed possibilities',()=>{
  const r = compare(data,{options:defaults,sheet:showcase})
  expect(r.examined).toBe(2)
  expect(r.proposed.activities.map(a=>a.id)).toEqual(['welcome','keynote','demos','awards','networking'])
  expect([r.pairs,r.before.fits,r.after.fits,query(finish(r.proposed)+10).fits]).toEqual([1,9,13,12])
  expect(finish(r.proposed)).toBe(1250)
  expect(rowsFor(r.proposed).at(-1)!.end).toBe(1280)
  expect(validate(r.proposed)).toBe('')
  expect(optimize(r.proposed,query).changed).toBe(false)
})

it('respects a locked award and keeps ties in original order',()=>{
  const locked = modified([{},{},{},{},{fixed:1270}])
  expect(optimize(locked,query)).toMatchObject({examined:1,changed:false})
  expect(optimize(modified([{},{},{},{required:true}]),query).changed).toBe(false)
})

it('rejects duplicates, cycles, wrong orders, invalid bookings and locks',()=>{
  for (const edit of [{id:'awards'},{after:['welcome']},{after:['awards']},{after:['absent']},
    {fixed:1170},{durationMin:0},{durationMin:1000},{title:' '}])
    expect(validate(modified([edit]))).toBeTruthy()
  expect(validate(modified(Array(5).fill({required:false})))).toBeTruthy()
  expect(validate(modified([{after:['demos']},{after:['welcome']}]))).toMatch(/circular/)
  expect(()=>optimize(modified([{fixed:1165}]),query)).toThrow()
})

it('checks all six orders and minimizes disruption for equal coverage',()=>{
  const sheet = {...showcase,activities:[
    {id:'a',title:'A',durationMin:30,required:false},
    {id:'b',title:'B',durationMin:90,required:true},
    {id:'c',title:'C',durationMin:10,required:false},
  ]}
  const r = optimize(sheet,query)
  expect(r.examined).toBe(6)
  expect(r.proposed.activities.map(a=>a.id)).toEqual(['b','a','c'])
  expect(r.pairs).toBe(1)
})
