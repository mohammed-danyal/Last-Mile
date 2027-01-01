import { useLayoutEffect, useRef, useState } from 'react'
import { validate } from '../domain/agenda'
import { displayTime, rowsFor, type RunSheet, type Activity } from '../domain/runSheet'
import { boardingStations, destinations, directOnly, type Timetable, type Options } from '../domain/journeys'
import { dateLabel, serviceDates } from './loadSchedule'

type Close = { close: () => void }
function Dialog({ title, close, children, save, error }: Close & {
  title:string, children:React.ReactNode, save:()=>void, error:string
}) {
  const modal = useRef<HTMLDialogElement>(null)
  // Close before React removes the node so the browser can restore focus.
  useLayoutEffect(()=>{
    const el = modal.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={modal} aria-labelledby="modal-title" onCancel={close}>
    <form onSubmit={e=>{e.preventDefault(); if (!error) save()}}>
      <div className="bar"><h2 id="modal-title">{title}</h2><button type="button" onClick={close}>Cancel</button></div>
      {children}
      <div className="save">
        {error && <p role="alert">{error} Results reflect the last saved inputs. Copy is paused until you save or cancel.</p>}
        <button className="primary" disabled={!!error}>Save changes</button>
      </div>
    </form>
  </dialog>
}

export function parseTime(value:string) {
  const [h,m] = value.split(':')
  return Number(h)*60+Number(m)
}

export function Editor({sheet, close, save}:Close & {sheet:RunSheet,save:(s:RunSheet)=>void}) {
  const [draft, setDraft] = useState(sheet)
  const end = rowsFor(draft).at(-1)!.end
  const [bookingEnd, setBookingEnd] = useState(rowsFor(sheet).at(-1)!.end)
  const error = validate(draft) || (end!==bookingEnd ? 'Match the activity total to the booking. The current agenda ends at '+displayTime(end,false)+'.' : '')
  return <Dialog title="Edit agenda" close={close} error={error} save={()=>save(draft)}>
    <div className="fields">
      <label>Booking starts<input type="time" value={displayTime(draft.startMin,true)}
        onChange={e=>{if(e.target.value)setDraft({...draft,startMin:parseTime(e.target.value)})}} /></label>
      <label>Booking ends<input type="time" value={displayTime(bookingEnd,true)}
        onChange={e=>{if(e.target.value)setBookingEnd(parseTime(e.target.value))}} /></label>
    </div>
    <ActivityFields items={draft.activities} set={activities=>setDraft({...draft,activities})}/>
  </Dialog>
}

export function ActivityFields({items,set,creating=false}:{
  items:readonly Activity[], set:(items:readonly Activity[])=>void, creating?:boolean
}) {
  const drag = useRef<number | null>(null)
  const nextId = useRef(1)
  function edit(id:string,patch:Partial<Activity>) {
    set(items.map(a=>a.id===id ? {...a,...patch} : a))
  }
  function move(i:number,dir:number) {
    const list = items.slice()
    list.splice(i+dir,0,...list.splice(i,1))
    set(list)
  }
  function add() {
    while(items.some(a=>a.id==='new'+nextId.current)) nextId.current++
    set([...items,{id:'new'+nextId.current++,title:'',required:false,durationMin:0}])
  }
  return <>
    {items.map((a,i)=><fieldset key={a.id}
      onDragOver={e=>e.preventDefault()}
      onDrop={e=>{
        e.preventDefault()
        if (drag.current !== null) move(drag.current,i-drag.current)
        drag.current=null
      }}>
      <legend draggable onDragStart={e=>{drag.current=i;e.dataTransfer.setData('text/plain',String(i))}}
        onDragEnd={()=>{drag.current=null}}>⠿ Activity {i+1}</legend>
      <div className="fields">
        <label>Name<input maxLength={55} value={a.title} onChange={e=>edit(a.id,{title:e.target.value})}/></label>
        <label>Minutes<input type="number" min="1" max="360" value={a.durationMin || ''} onChange={e=>edit(a.id,{durationMin:Number(e.target.value)})}/></label>
        <label>Fixed start<input type="time" value={a.fixed===undefined?'':displayTime(a.fixed,true)} onChange={e=>edit(a.id,{fixed:e.target.value?parseTime(e.target.value):undefined})}/></label>
      </div>
      <div className="actions">
        <label><input type="checkbox" checked={a.required} onChange={e=>edit(a.id,{required:e.target.checked})}/> Required</label>
        {a.fixed!==undefined && <button type="button" onClick={()=>edit(a.id,{fixed:undefined})}>Unlock</button>}
        <button type="button" aria-label={'Move '+(a.title||'activity '+(i+1))+' up'} disabled={!i} onClick={()=>move(i,-1)}>↑</button>
        <button type="button" aria-label={'Move '+(a.title||'activity '+(i+1))+' down'} disabled={i===items.length-1} onClick={()=>move(i,1)}>↓</button>
        <button type="button" disabled={!creating && items.length<=2} onClick={()=>set(items.filter(item=>item.id!==a.id).map(item=>({...item,after:item.after?.filter(k=>k!==a.id)})))}>Remove</button>
      </div>
      <details><summary>Must follow · {a.after?.length || 0}</summary>
        <div className="actions">{items.filter(b=>b.id!==a.id).map(b=><label key={b.id}>
          <input type="checkbox" checked={a.after?.includes(b.id)??false}
            onChange={e=>edit(a.id,{after:e.target.checked?[...a.after??[],b.id]:a.after?.filter(k=>k!==b.id)})}/>{b.title||'Unnamed activity'}
        </label>)}</div>
      </details>
    </fieldset>)}
    <button type="button" disabled={items.length>=8} onClick={add}>+ Add activity</button>
  </>
}

export function DateField({day,choose}:{day:string,choose:(day:string)=>void}) {
  return <label>Event date
    <select required value={day} onChange={e=>choose(e.target.value)}>
      <option value="" disabled>Choose a date</option>
      {serviceDates.map(date=><option key={date} value={date}>
        {new Date(date).toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'})}, {dateLabel(date)}
      </option>)}
    </select>
    <small className="basis">Frozen Boston schedules only. Other dates are unavailable.</small>
  </label>
}

export type EventDetails = Pick<RunSheet,'event'|'venue'|'hub'|'originId'|'serviceDate'>

export function EventLocation({data,sheet,options,save,close}: Close & {
  data:Timetable, sheet:RunSheet, options:Options, save:(details:EventDetails, options:Options)=>void
}) {
  const [event,setEvent] = useState(sheet.event)
  const [venue,setVenue] = useState(sheet.venue??'')
  const [serviceDate,setServiceDate] = useState(sheet.serviceDate)
  const [originId,setOrigin] = useState(sheet.originId)
  const [useAll,setUseAll] = useState(false)
  const origins = boardingStations(data)
  const origin = origins.find(s=>s.id===originId)!
  const available = destinations(data,originId)
  const prior = destinations(data,sheet.originId)
  const selected = prior.filter(s=>options.weights[s.id])
  const custom = selected.length>0 && selected.length<prior.length
  const removed = selected.filter(s=>!available.includes(s))
  const next = !custom || useAll ? available : selected.filter(s=>available.includes(s))
  const error = !event.trim() ? 'Enter an event name.' :
    !serviceDates.includes(serviceDate) ? 'Choose a supported event date.' :
    !next.length ? 'No selected destinations remain. Choose all supported destinations or another station.' : ''

  function commit() {
    const weights = next.length===available.length ? {} : Object.fromEntries(next.map(s=>[s.id,1]))
    save({event:event.trim(),venue:venue.trim()||undefined,originId,hub:origin.name,serviceDate},
      {...options,weights,extra:directOnly(originId)?0:options.extra})
  }
  return <Dialog title="Event and location" close={close} error={error} save={commit}>
    <div className="event-fields">
      <label>Event name<input required maxLength={80} value={event} onChange={e=>setEvent(e.target.value)}/></label>
      <DateField day={serviceDate} choose={setServiceDate}/>
      <label>Venue name (optional)<input maxLength={80} value={venue} onChange={e=>setVenue(e.target.value)}/></label>
      <label>Boarding station<select value={originId} onChange={e=>{setOrigin(e.target.value);setUseAll(false)}}>
        {origins.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select></label>
    </div>
    <p>Choose where attendees board. The venue name is a label. Allow {options.access} min to reach the platform or adjust it in Journey settings.</p>
    <div aria-live="polite">
      <p><b>{next.length} of {available.length} destinations selected</b> · {directOnly(originId)
        ? 'Direct rail only. The extra transfer allowance resets to zero.'
        : 'Direct rail or one change at Downtown Crossing.'}</p>
      {originId!==sheet.originId&&(!custom
        ? <p>All supported destinations will be selected for {origin.name}. The set differs by station.</p>
        : <>
          {removed.length>0&&<p className="warning">Unavailable from {origin.name} · {removed.map(s=>s.name).join(', ')}</p>}
          <label><input type="checkbox" checked={useAll} onChange={e=>setUseAll(e.target.checked)}/> Use all supported destinations</label>
        </>)}
    </div>
  </Dialog>
}

export function Settings({data, originId, options, save, close}: Close & {
  data:Timetable,originId:string,options:Options,save:(o:Options)=>void
}) {
  const stations = destinations(data,originId)
  const [ids,setIds] = useState(()=>stations.filter(s=>!Object.keys(options.weights).length || options.weights[s.id]).map(s=>s.id))
  const [draft,setDraft] = useState(options)
  const error = !ids.length?'Choose at least one destination.':draft.cutoff<1080 || draft.cutoff>1530?'Choose a deadline from 6 PM to 1:30 AM the next day.':''
  return <Dialog title="Journey settings" close={close} error={error}
    save={()=>save({...draft,weights:Object.fromEntries(ids.map(k=>[k,1]))})}>
    <p>Boston time · {dateLabel(data.date)}. After midnight, only trips on this service day count.</p>
    <div className="fields">
      <label>Minutes to board<input type="number" min="0" max="30" required value={draft.access} onChange={e=>setDraft({...draft,access:+e.target.value})}/></label>
      <label>Arrive by<input type="time" required value={displayTime(draft.cutoff%1440,true)}
        onChange={e=>{if(e.target.value){const m=parseTime(e.target.value);setDraft({...draft,cutoff:m<1080?m+1440:m})}}}/></label>
      {!directOnly(originId)&&<label>Extra transfer min<input type="number" min="0" max="10" required value={draft.extra} onChange={e=>setDraft({...draft,extra:+e.target.value})}/></label>}
    </div>
    <DestinationFields stations={stations} ids={ids} setIds={setIds}/>
  </Dialog>
}

export function DestinationFields({stations,ids,setIds}:{
  stations:Timetable['stations'], ids:string[], setIds:(ids:string[])=>void
}) {
  return <>
    <div className="bar"><h3>Destinations · {ids.length}</h3>
      <button type="button" onClick={()=>setIds(ids.length===stations.length?[]:stations.map(s=>s.id))}>{ids.length===stations.length?'Clear all':'Select all'}</button></div>
    <div className="choices">{stations.map(s=><label key={s.id}>
      <input type="checkbox" checked={ids.includes(s.id)} onChange={e=>setIds(e.target.checked?[...ids,s.id]:ids.filter(k=>k!==s.id))}/>{s.name}
    </label>)}</div>
  </>
}
