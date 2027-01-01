import { useState, useMemo, useRef } from 'react'
import { defaults, directOnly, feasible, search, type Options } from '../domain/journeys'
import { displayTime, rowsFor, type RunSheet } from '../domain/runSheet'
import { finish } from '../domain/agenda'
import type { Input } from '../worker/plan'
import { NewEvent } from './NewEvent'
import { usePlan } from './usePlan'
import { Timeline } from './Timeline'
import { StationMap } from './StationMap'
import { Editor, EventLocation, Settings, type EventDetails } from './Editor'
import { Journey } from './Journey'
import { simulate } from '../domain/overrun'
import { Overrun } from './Overrun'
import { runSheetText } from '../domain/export'
import { CopySheet } from './CopySheet'
import { OfflineNote } from './OfflineNote'
import { dateLabel } from './loadSchedule'

export function RunSheetView({ sheet: sample }: { sheet: RunSheet }) {
  const sheetHeading = useRef<HTMLHeadingElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const demo = new URLSearchParams(location.search).has('demo')
  const [input,setInput] = useState<Input|null>(()=>demo ? {sheet:sample,options:defaults} : null)
  const [previous,setPrevious] = useState<RunSheet>()
  const [clock,setClock] = useState(false)
  const [dialog,setDialog] = useState('')
  const [sort,setSort] = useState(false)
  const [list,setList] = useState(false)
  const [compare,setCompare] = useState(false)
  const [preview,setPreview] = useState<number>()
  const [delay,setDelay] = useState(0)
  const [selected,setSelected] = useState(demo?'place-SB-0189':'')
  const [draftDate,setDraftDate] = useState('')
  const day = input?.sheet.serviceDate ?? draftDate
  const {plan,error,data,directory,retry} = usePlan(input,day)
  const query = useMemo(()=>data && input && search(data,input.options,input.sheet),[data,input])
  const header = (
    <header>
      <div className="masthead">
        <div className="brand">
          <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden="true">
            <path d="M5 22h9L26 6h9" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle cx="5" cy="22" r="5" fill="currentColor" />
            <circle cx="35" cy="6" r="5" fill="#f5bf62" />
          </svg> Last Mile
        </div>
        <span className="location">Boston{input && ' / '+input.sheet.hub}</span>
        {input&&<button className="toggle" aria-pressed={clock} onClick={()=>setClock(!clock)}>24-hour clock</button>}
        {input?<a className="nav" href="/">New event</a>:<a className="nav" href="/?demo">Open example</a>}
      </div>
    </header>
  )
  const sources = (
    <details className="source">
      <summary>Timetable sources and limitations</summary>
      {import.meta.env.PROD&&(!day||data)&&<OfflineNote/>}
      <p>Frozen schedules for January 13 and 16, 2027 · Boston time. After midnight (+1), only trips on the selected service day count. Coverage counts selected destination stations. No attendance or live predictions.</p>
      <p>Schedule data provided by MassDOT · <a href="https://github.com/mbta/gtfs-documentation">MBTA Winter 2027 D</a>.
        Independent planning estimate. <a href="https://www.mass.gov/doc/developers-license-agreement-11132009/download">Data terms</a> · <a href="https://www.mbta.com/trip-planner">Check your trip</a>.</p>
    </details>
  )
  const warning = error&&<div role="alert">
    <p>{error} {input?'Your agenda is preserved. Comparison and copy are paused.':'Your entries are preserved. Retry before planning.'}</p>
    <button onClick={retry}>Retry schedule</button>
  </div>
  if (!input) return <>
    {header}
    <main className="creation">
      {warning}
      <NewEvent data={data} day={draftDate} chooseDate={setDraftDate} blocked={!!error} start={next=>{
        setInput(next)
        setSelected(Object.keys(next.options.weights)[0]!)
        window.scrollTo(0,0)
      }}/>
      {sources}
    </main>
  </>

  const {sheet,options} = input
  const {originId} = sheet
  const direct = directOnly(originId)
  const time = (minutes:number)=>displayTime(minutes,clock)
  const active = compare && plan ? plan.proposed : sheet
  const cases = compare && plan && query ? simulate(finish(sheet),finish(plan.proposed),query) : undefined
  const scenario = cases?.find(c=>c.delay===delay)
  const simulatedFinish = finish(active)+delay
  const sliderEnd = Math.max(1380,simulatedFinish)
  const release = preview ?? simulatedFinish
  const report = plan && query?.(release)
  const before = scenario?.before ?? plan?.before
  const after = scenario?.after ?? plan?.after
  const current = report?.results.find(r=>r.station.id===selected) ?? report?.results[0]
  const gains = report?.results.filter((o,i)=>feasible(o)&&!feasible(before!.results[i]!))??[]
  const lost = report?.results.filter((o,i)=>!feasible(o)&&feasible(before!.results[i]!))??[]
  const rows = rowsFor(sheet)
  const close = ()=>setDialog('')
  function chooseDelay(minutes:number) { setDelay(minutes);setPreview(undefined) }
  function showPlan(on:boolean) { setCompare(on);chooseDelay(0) }
  function replaceSheet(next:RunSheet, undo?:RunSheet, settings=options) {
    setInput({sheet:next,options:settings})
    setPrevious(undo)
    showPlan(false)
    close()
  }
  function resetExample() {
    replaceSheet(sample,undefined,defaults)
    setClock(false)
    setList(false)
    setSort(false)
    setSelected('place-SB-0189')
  }
  function updateLocation(details:EventDetails, next:Options) {
    setInput({sheet:{...sheet,...details},options:next})
    if (previous) setPrevious({...previous,...details})
    chooseDelay(0)
    close()
  }
  const ready = !error && !dialog && preview===undefined && !!plan?.before.known
  const canCopy = ready && (compare || !plan?.changed || previous)
  return <>
    {header}
    <main>
      <div className="bar title">
        <div>
          <div className="context">
            <span className="label">{sheet===sample?'Example event':'Event plan'}</span>
            <time dateTime={sheet.serviceDate}>{dateLabel(sheet.serviceDate)}</time>
          </div>
          <small className="basis">Published timetable · {demo?'Illustrative rider groups':'Selected destinations'} · Boston</small>
          <h1>{sheet.event}</h1>
          <div className="event-location">
            <span>{sheet.venue&&<>{sheet.venue} · </>}Board at <b>{sheet.hub}</b></span>
            <button disabled={!directory} onClick={()=>setDialog('location')}>Edit event &amp; location</button>
          </div>
        </div>
        <div className="actions">
          {demo&&<button onClick={resetExample}>Reset example</button>}
          <button disabled={!data} onClick={()=>setDialog('settings')}>Journey settings</button>
          <button className="primary" disabled={!plan} onClick={()=>showPlan(!compare)}>
            {compare?'Back to original':'Compare agendas'}
          </button>
        </div>
      </div>
      {warning}
      <div className="desk">
        <div className="left">
          <section className="sheet">
            <div className="bar"><h2 tabIndex={-1} ref={sheetHeading}>Run sheet <span>· Boston time</span></h2>
              <button onClick={()=>setDialog('edit')}>Edit agenda</button>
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
              <div><dt>Required program ends</dt><dd>{time(finish(sheet))}</dd></div>
              <div><dt>Venue closes</dt><dd>{time(rows.at(-1)!.end)}</dd></div>
            </dl>
          </section>
          <section className="change">
            <span className="label">Schedule comparison {delay>0&&' · +'+delay+' min simulation'}</span>
            <p role="status" className="score">{error?'Unavailable':plan&&before&&after?
              `${before.fits}/${before.known} → ${after.fits}/${after.known}`:'Checking…'}</p>
            {plan&&<><p>{plan.changed?
              `End required activities at ${time(finish(plan.proposed))}. Keep every activity and the same booking.`:
              !before?.known?'No known destinations.':sheet.activities.every(a=>a.required)?
                'All activities are required. Reordering cannot change the finish.':
                'No legal order improves on this agenda, including the ten-minute stress test.'}</p>
              <small>{plan.examined} valid {plan.examined===1?'order':'orders'} · Equal weight per station</small>
            </>}
            {previous&&<div className="actions">
              <button onClick={()=>{replaceSheet(previous);sheetHeading.current?.focus()}}>Undo applied agenda</button>
            </div>}
            {canCopy&&!compare&&<CopySheet key={String(clock)} text={runSheetText(sheet,options,clock,0)}/>}
          </section>
          {compare&&plan&&<section className="compare">
            <h2>Agenda comparison</h2>
            {cases&&scenario&&<Overrun cases={cases} selected={scenario} choose={chooseDelay}/>}
            <Timeline title="Original" sheet={sheet} clock={clock}/>
            <Timeline title="Proposed" sheet={plan.proposed} clock={clock}/>
            <p>{plan.pairs} reversed activity {plan.pairs===1?'pair':'pairs'}. Anyone leaving after the required program may miss optional activities.</p>
            {preview!==undefined&&<p>Return to the agenda to apply or copy the proposed times.</p>}
            {ready&&plan.changed&&<button className="primary" onClick={()=>{replaceSheet(plan.proposed,sheet);sheetHeading.current?.focus()}}>Apply proposed agenda</button>}
            {canCopy&&<CopySheet key={delay+String(clock)} text={runSheetText(plan.proposed,options,clock,delay)}/>}
          </section>}
          {sources}
        </div>
        <div className="right">
          {report&&data&&current&&<section aria-label="Station coverage">
            <div className="bar station-header">
              <div><h2 aria-live="polite">{preview!==undefined?'Preview':compare?'Proposed':'Original'} · {report.fits} of {report.known} destinations{delay>0&&preview===undefined?' · +'+delay+' min':''}</h2>
                <p>Arrive by {time(options.cutoff)} · {options.access} min to board · {direct?'Direct only':'+'+options.extra+' min transfer'}</p>
              </div>
              <div className="switch">
                <button aria-pressed={!list} onClick={()=>setList(false)}>Map</button>
                <button aria-pressed={list} onClick={()=>setList(true)}>List</button>
              </div>
            </div>
            <div className="slider">
              <div className="bar">
                <label htmlFor="release">Explore release time · <b>{time(release)}</b></label>
                {preview!==undefined&&<button onClick={()=>{setPreview(undefined);slider.current?.focus()}}>Return to agenda</button>}
              </div>
              <input ref={slider} id="release" type="range" min={1020} max={sliderEnd} value={release} aria-valuetext={time(release)} onChange={e=>setPreview(+e.target.value)}/>
              <div className="bar"><small>{time(1020)}</small><small>{time(sliderEnd)}</small></div>
            </div>
            {list?<><button className="sort" onClick={()=>setSort(!sort)}>{sort?'Sort by station':'Sort by result'}</button>
            <div className="destinations">
              {report.results.map((r,i)=>({r,i})).sort((a,b)=>(sort?a.r.state.localeCompare(b.r.state):0)||a.r.station.name.localeCompare(b.r.station.name)).map(({r,i})=><button key={r.station.id} aria-pressed={r===current} onClick={()=>setSelected(r.station.id)}>
                <b>{r.station.name}</b>
                <span>{compare?'Original '+before!.results[i]!.state+' → ':''}{r.state}</span>
              </button>)}
            </div></>:<StationMap data={data} report={report} selected={current.station.id} pick={setSelected} gained={gains.map(r=>r.station.id)}/>}
            <div className="scope">{report.origin.name} · {direct
              ? 'Direct Red Line, Needham, Franklin and Providence/Stoughton service only.'
              : 'Direct Orange, Needham, Franklin and Providence/Stoughton service, plus one Orange → Red change at Downtown Crossing.'} Tight trips fail with a five-minute delay. {report.unknown} unknown.</div>
            {(compare||preview!==undefined)&&<div className="diff" aria-live="polite">
              <p><b>Gained</b> {gains.map(o=>o.station.name).join(', ')||'None'}</p>
              <p><b>Lost</b> {lost.map(o=>o.station.name).join(', ')||'None'}</p>
              <p><b>Still outside cutoff</b> {report.results.filter(o=>!feasible(o)&&o.state!=='Unknown').map(o=>o.station.name).join(', ')||'None'}</p>
            </div>}
            <Journey origin={report.origin.name} deadline={options.cutoff} result={current} ready={report.ready} clock={clock}/>
          </section>}
        </div>
      </div>
    </main>
    {dialog==='edit'&&<Editor sheet={sheet} close={close} save={s=>replaceSheet(s)}/>}
    {dialog==='location'&&directory&&<EventLocation data={directory} sheet={sheet} options={options} close={close} save={updateLocation}/>}
    {dialog==='settings'&&data&&<Settings data={data} originId={originId} options={options} close={close} save={o=>{setInput({sheet,options:o});setPreview(undefined);close()}}/>}
  </>
}
