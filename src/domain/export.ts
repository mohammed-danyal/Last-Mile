import { finish, validate } from './agenda'
import type { Options } from './journeys'
import { displayTime, rowsFor, type RunSheet } from './runSheet'

// Only public schedule fields and timing assumptions cross the export boundary.
// Never serialize a scenario, selected station, weights or a coverage report.
export function runSheetText(
  sheet: RunSheet,
  { access, cutoff, extra }: Pick<Options, 'access' | 'cutoff' | 'extra'>,
  clock: boolean,
  delay: number,
) {
  const invalid = validate(sheet)
  if (invalid) throw Error(invalid)
  const time = (minute: number) => displayTime(minute, clock)
  const rows = rowsFor(sheet)
  return [
    sheet.event + ' · ' + sheet.serviceDate + ' · Boston local time',
    ...rows.map(a => time(a.start) + ' – ' + time(a.end) + '  ' + a.title.trim() +
      (a.required ? ' (required)' : ' (optional)')),
    'Required program ends ' + time(finish(sheet)) + ' · Venue closes ' + time(rows.at(-1)!.end),
    'Allow ' + access + ' min to board at ' + sheet.hub + '. Arrive by ' + time(cutoff) +
      '. Extra transfer allowance ' + extra + ' min.',
    'Equal weight per known example destination. Unknowns excluded. Selected direct rail or one Orange to Red transfer only.',
    'Scheduled trips only. +1 means the next calendar day on this timetable. Check your trip before leaving.',
    ...(rows.some(a => !a.required) ? ['Leaving after required activities may mean missing optional activities.'] : []),
    ...(delay ? ['Simulation only · +' + delay + ' min would exceed the booking if all activities keep their length.'] : []),
    'Schedule data provided by MassDOT · MBTA Winter 2027 D · Independent planning estimate.',
  ].join('\n')
}
