import { useState } from 'react'
import { validate } from '../domain/agenda'
import { boardingStations, destinations, directOnly, type Timetable } from '../domain/journeys'
import { displayTime, type Activity, type RunSheet } from '../domain/runSheet'
import type { Input } from '../worker/plan'
import { ActivityFields, DateField, DestinationFields, parseTime } from './Editor'

function validMinutes(value:string, max:number) {
  return value!=='' && Number.isInteger(+value) && +value>=0 && +value<=max
}

export function NewEvent({data,day,chooseDate,blocked,start}:{
  data?:Timetable, day:string, chooseDate:(day:string)=>void, blocked:boolean, start:(input:Input)=>void
}) {
  const [event,setEvent] = useState('')
  const [venue,setVenue] = useState('')
  const [originId,setOrigin] = useState('')
  const [booking,setBooking] = useState('')
  const [activities,setActivities] = useState<readonly Activity[]>([])
  const [access,setAccess] = useState('')
  const [deadline,setDeadline] = useState('')
  const [extra,setExtra] = useState('')
  const [ids,setIds] = useState<string[]>([])

  const origins = data ? boardingStations(data) : []
  const origin = origins.find(s=>s.id===originId)
  const stations = data && origin ? destinations(data,origin.id) : []
  const direct = directOnly(originId)
  const startMin = parseTime(booking)
  const duration = activities.reduce((total,a)=>total+a.durationMin,0)
  const arrival = parseTime(deadline)
  const cutoff = arrival<1080 ? arrival+1440 : arrival
  const sheet:RunSheet|undefined = data && origin && {
    event:event.trim(), venue:venue.trim(), city:'Boston', serviceDate:data.date,
    originId:origin.id, hub:origin.name, startMin, activities,
  }
  const agendaError = booking && sheet ? validate(sheet) : ''
  const issue = !day ? 'Choose an event date.' :
    blocked ? 'Retry the timetable or choose another date.' :
    !data ? 'Loading the timetable…' :
    !event.trim() ? 'Enter an event name.' :
    !venue.trim() ? 'Enter a venue name.' :
    !sheet ? 'Choose a boarding station.' :
    !booking ? 'Enter the booking start time.' :
    agendaError || (!validMinutes(access,30) ? 'Allow 0–30 whole minutes to board.' :
      !deadline || cutoff>1530 ? 'Choose an arrival deadline from 6 PM to 1:30 AM the next day.' :
      !direct && !validMinutes(extra,10) ? 'Allow 0–10 extra whole minutes for transfers.' :
      !ids.length ? 'Choose at least one destination.' : '')

  return <>
    <div className="title">
      <div className="context"><span className="label">Boston time</span>
        <span>January 13 or 16, 2027</span>
      </div>
      <h1>Plan a new event</h1>
      <p>See which stations are reachable after the required activities. Compare agendas within the same booking.</p>
    </div>
    <form onSubmit={e=>{
      e.preventDefault()
      if (!sheet || issue) return
      start({sheet,options:{access:+access,cutoff,extra:direct?0:+extra,
        weights:Object.fromEntries(ids.map(id=>[id,1]))}})
    }}>
      <div className="setup">
        <div>
          <section>
            <h2>Event and location</h2>
            <div className="event-fields">
              <label>Event name<input required maxLength={80} value={event} onChange={e=>setEvent(e.target.value)}/></label>
              <DateField day={day} choose={chooseDate}/>
              <label>Venue name<input required maxLength={80} value={venue} onChange={e=>setVenue(e.target.value)}/></label>
              <label>Boarding station<select required disabled={!data} value={originId}
                onChange={e=>{setOrigin(e.target.value);setIds([]);setExtra('')}}>
                <option value="">{!day?'Choose a date first':!data?'Awaiting schedule':'Choose a station'}</option>
                {origins.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
              </select></label>
            </div>
            <p>The venue appears on the run sheet. Only Ruggles, Back Bay and South Station are supported. Changing stations clears your destination choices.</p>
          </section>
          <section>
            <h2>Agenda <span>· 5 PM to 11 PM</span></h2>
            <p>Add 2–8 activities in order. Mark at least one required. Leave fixed starts blank for flexible activities.</p>
            <div className="fields">
              <label>Booking starts<input type="time" required value={booking} onChange={e=>setBooking(e.target.value)}/></label>
              {booking && duration>0 && startMin+duration<=1380 &&
                <span>Ends {displayTime(startMin+duration,false)} · {duration} min</span>}
            </div>
            <ActivityFields creating items={activities} set={setActivities}/>
            {agendaError&&<p className="warning">{agendaError}</p>}
          </section>
        </div>
        <section>
          <h2>Journey settings</h2>
          <p>Include the walk from the venue to the platform. Set a station arrival deadline between 6 PM and 1:30 AM the next day.</p>
          <div className="fields">
            <label>Minutes to board<input type="number" min="0" max="30" required value={access} onChange={e=>setAccess(e.target.value)}/></label>
            <label>Arrive by<input type="time" required value={deadline} onChange={e=>setDeadline(e.target.value)}/></label>
            {origin&&!direct&&<label>Extra transfer min<input type="number" min="0" max="10" required value={extra} onChange={e=>setExtra(e.target.value)}/></label>}
          </div>
          {origin ? <>
            <p>{direct?'Direct rail only.':'Allow 0–10 minutes beyond the transfer minimum at Downtown Crossing.'} Each selected destination counts once.</p>
            <DestinationFields stations={stations} ids={ids} setIds={setIds}/>
          </> : <p>Choose a boarding station to see supported destinations.</p>}
        </section>
      </div>
      <div className="bar plan-action">
        <span aria-live="polite">{issue || 'Ready to check scheduled journeys.'}</span>
        <button className="primary" disabled={!!issue}>Plan event</button>
      </div>
    </form>
  </>
}
