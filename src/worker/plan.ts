import { finish, optimize } from '../domain/agenda'
import { search, type Options, type Timetable } from '../domain/journeys'
import type { RunSheet } from '../domain/runSheet'

export interface Input { sheet: RunSheet, options: Options }
export function compare(data: Timetable, input: Input) {
  const query = search(data, input.options, input.sheet)
  if (data.stations.find(s=>s.id===input.sheet.originId)?.name !== input.sheet.hub)
    throw RangeError('Boarding station name and ID disagree')
  const decision = optimize(input.sheet,query)
  return {...decision, before:query(finish(input.sheet)), after:query(finish(decision.proposed))}
}
export type Plan = ReturnType<typeof compare>
