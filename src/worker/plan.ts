import { finish, optimize } from '../domain/agenda'
import { search, type Options, type Timetable } from '../domain/journeys'
import type { RunSheet } from '../domain/runSheet'

export interface Input { sheet: RunSheet, options: Options }
export function compare(data: Timetable, input: Input) {
  const query = search(data, input.options)
  const decision = optimize(input.sheet,query)
  return {...decision, before:query(finish(input.sheet)), after:query(finish(decision.proposed))}
}
export type Plan = ReturnType<typeof compare>
