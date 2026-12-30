import { finish } from '../domain/agenda'
import { displayTime, rowsFor, type RunSheet } from '../domain/runSheet'

export function Timeline({sheet,clock,title}:{sheet:RunSheet,clock:boolean,title:string}) {
  return <div className="timeline">
    <div className="bar"><b>{title}</b><span>Required until {displayTime(finish(sheet),clock)}</span></div>
    <div className="segments">{rowsFor(sheet).map(r=>
      <div key={r.id} className={r.required?'':'optional'} style={{flex:r.durationMin}}
        title={r.title+' · '+displayTime(r.start,clock)+' · '+r.durationMin+' min'}>
        <span>{r.title}</span>
      </div>)}</div>
    <ol className="sequence">{rowsFor(sheet).map(r=><li key={r.id}>{displayTime(r.start,clock)} {r.title}{!r.required?' (optional)':''}</li>)}</ol>
  </div>
}
