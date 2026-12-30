import { useState, useMemo } from 'react'
import { defaults } from '../domain/journeys'
import { usePlan } from './usePlan'
import { displayTime, rowsFor, type RunSheet } from '../domain/runSheet'

const calendar = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric',
})

export function RunSheetView({ sheet }: { sheet: RunSheet }) {
  const [use24Hour, setUse24Hour] = useState(false)
  const rows = rowsFor(sheet)
  const input = useMemo(()=>({sheet, options:defaults}),[sheet])
  const {plan,error} = usePlan(input)
  const required = rows.filter(row => row.required).at(-1)
  const last = rows.at(-1)
  const time = (minutes: number) => displayTime(minutes, use24Hour)

  return <>
    <header>
      <div className="masthead">
        <div className="brand">
          <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden="true">
            <path d="M5 22h9L26 6h9" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle cx="5" cy="22" r="5" fill="currentColor" />
            <circle cx="35" cy="6" r="5" fill="#f5bf62" />
          </svg>
          Last Mile
        </div>
        <span>{sheet.city} / {sheet.hub}</span>
      </div>
    </header>
    <main>
      <div className="context">
        <span className="label">Example event</span>
        <time dateTime={sheet.serviceDate}>{calendar.format(new Date(sheet.serviceDate))}</time>
      </div>
      <h1>{sheet.event}</h1>
      <div className="tools">
        <h2>Run sheet <span>· {sheet.city} time</span></h2>
        <button type="button" aria-pressed={use24Hour} onClick={() => setUse24Hour(!use24Hour)}>
          24-hour clock
        </button>
      </div>
      <table aria-label="Program in scheduled order">
        <thead><tr><th>Start</th><th>Activity</th><th>Length</th></tr></thead>
        <tbody>
          {rows.map(row => <tr key={row.id}>
            <td>{time(row.start)}</td>
            <th scope="row">{row.title} {!row.required && <small>Optional</small>}</th>
            <td>{row.durationMin} min</td>
          </tr>)}
        </tbody>
      </table>
      <dl>
        <div><dt>Required program ends</dt><dd>{required ? time(required.end) : '—'}</dd></div>
        <div><dt>Venue closes</dt><dd>{last ? time(last.end) : '—'}</dd></div>
      </dl>
      <p role="status">{error || (plan ? `Reachable by 10:15 PM · ${plan.before.fits}/${plan.before.known} destinations in this order · ${plan.after.fits}/${plan.after.known} with awards before networking` : 'Checking schedule…')}</p>
      <details>
        <summary>About this example and its sources</summary>
        <p>This illustrative agenda uses {sheet.hub} as its departure hub with ten minutes to board. Coverage refers to selected rail stations.</p>
        <p>Boston research uses schedule data provided by MassDOT · <a href="https://github.com/mbta/gtfs-documentation">MBTA Winter 2027 D</a>.
          Last Mile is an independent student project.</p>
      </details>
    </main>
  </>
}
