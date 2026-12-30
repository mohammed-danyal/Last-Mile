import { expect, it } from 'vitest'
import { showcase } from '../../fixtures/showcase'
import { runSheetText } from '../../src/domain/export'
import { defaults } from '../../src/domain/journeys'

it('exports revised timing, credit and warnings without any station results or weights', () => {
  const [welcome,keynote,demos,networking,awards] = showcase.activities
  const revised = {...showcase,activities:[welcome,keynote,demos,awards,networking]}
  const options = {...defaults,weights:{'place-brntn':777,'Stoughton':888}}
  const text = runSheetText(revised,options,false,10)
  for (const phrase of [
    '2027-01-13','8:40 PM – 8:50 PM  Awards (required)','8:50 PM – 9:20 PM  Networking (optional)',
    'Required program ends 8:50 PM','Venue closes 9:20 PM','10 min to board at Ruggles',
    'Arrive by 10:15 PM','Extra transfer allowance 0 min','Equal weight','+10 min would exceed',
    'MassDOT','MBTA Winter 2027 D','missing optional activities',
  ]) expect(text).toContain(phrase)
  expect(text).not.toMatch(/Stoughton|place-brntn|777|888|13\/16|9\/16|Braintree/)
})

it('reflects custom journey assumptions and next-day deadlines in 24-hour time', () => {
  const text = runSheetText(showcase,{access:16,cutoff:1530,extra:4},true,0)
  expect(text).toContain('16 min to board at Ruggles. Arrive by 01:30 +1. Extra transfer allowance 4 min.')
  expect(text).not.toContain('Simulation')
})

it('rejects an invalid agenda at the export boundary', () => {
  expect(()=>runSheetText({...showcase,activities:[]},defaults,false,0)).toThrow('2 to 8 activities')
})
