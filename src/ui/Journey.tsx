import { type Outcome, type Ride } from '../domain/journeys'
import { displayTime } from '../domain/runSheet'

export function Journey({origin, result, ready, clock, deadline}: { origin:string, deadline:number, result:Outcome, ready:number, clock:boolean }) {
  const {station,state,trip,missed} = result
  const time = (sec:number)=>displayTime(Math.floor(sec/60),clock)
  function leg(r: Ride,origin:string) {
    return <li><strong>{time(r.dep)}</strong> · {origin} → {r.dest==='place-dwnxg'?'Downtown Crossing':station.name}
      <span>{r.number?'Train '+r.number:r.route+' Line'} toward {r.headsign} · arrives {time(r.arr)}{r.approximate?' (approx.)':''}</span></li>
  }
  return <section className="journey" aria-label="Journey details" aria-live="polite">
    <div className="bar"><h3>{station.name}</h3><strong>{state}</strong></div>
    <p>Arrive by {displayTime(deadline,clock)} · Ready at {origin} {time(ready)}{trip && ' · '+Math.floor((trip.first.dep-ready)/60)+' min before boarding'}</p>
    {state==='Tight'&&<p>Five minutes later, no trip in scope meets the deadline.</p>}
    {state==='Unknown'&&<p>Incomplete station or transfer data. Excluded from coverage.</p>}
    {missed&&<p className="warning">Missed the {time(missed.first.dep)} {missed.first.number?'train '+missed.first.number:missed.first.route+' Line departure'} by {Math.ceil((ready-missed.first.dep)/60)} min.</p>}
    {state==='No eligible departure'&&<p>This station is covered, but no eligible departure remains on the selected timetable. Other routes may exist.</p>}
    {state==='Misses deadline'&&<p>The earliest remaining arrival is after the deadline.</p>}
    {trip&&<ol>
      {leg(trip.first,origin)}
      {trip.minSec!==undefined&&<>
        <li>Transfer · {trip.minSec} s required · {trip.slack} s spare</li>
        {leg(trip.last,'Downtown Crossing')}
      </>}
    </ol>}
  </section>
}
