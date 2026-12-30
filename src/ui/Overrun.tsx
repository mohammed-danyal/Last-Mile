import type { simulate } from '../domain/overrun'
import './overrun.css'

type Cases = ReturnType<typeof simulate>

export function Overrun({ cases, selected, choose }: {
  cases: Cases
  selected: Cases[number]
  choose: (delay: number) => void
}) {
  const first = cases.find(c => c.proposedLoss.length)
  return <section className="overrun" aria-label="Overrun simulation">
    <h3>What if we run late?</h3>
    <p>Delay both required finishes. Train times stay fixed.</p>
    <div className="delays">
      <div><b>Minutes</b><span>Original</span><span>Proposed</span></div>
      {cases.map(c => <button key={c.delay} aria-pressed={selected === c}
        aria-label={`Simulate +${c.delay} min, original ${c.before.fits} of ${c.before.known}, proposed ${c.after.fits} of ${c.after.known}`}
        onClick={() => choose(c.delay)}>
        <b>+{c.delay}<span className="compact"> min</span></b>
        <span><span className="compact">Original </span>{c.before.fits}/{c.before.known}</span>
        <span><span className="compact">Proposed </span>{c.after.fits}/{c.after.known}</span>
      </button>)}
    </div>
    <div aria-live="polite">
      <p>{first ? 'First proposed loss among tested delays · +'+first.delay+' min · '+first.proposedLoss.join(', ')
        : 'No proposed losses within 15 minutes.'}</p>
      {selected.delay > 0 && <>
        <p><b>Lost vs each on-time agenda</b><br/>
          Original · {selected.originalLoss.join(', ') || 'None'}<br/>
          Proposed · {selected.proposedLoss.join(', ') || 'None'}</p>
        <p className="warning">Room conflict · Keeping every activity at full length would exceed the booking by {selected.delay} min. The agenda is unchanged.</p>
      </>}
    </div>
  </section>
}
