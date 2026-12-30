import { directOnly, feasible, interchange, type Report, type Timetable } from '../domain/journeys'

// Fixed extents for two views of the January Boston pilot, in local lon/lat.
// Text offsets keep adjacent labels separate. Every marker uses feed coordinates.
const cityLabels: Record<string,[number,number]> = {
  'Oak Grove':[12,-4], 'Malden Center':[12,6], 'Harvard':[-11,-4],
  'Central':[-14,9], 'North Station':[12,-6], 'Back Bay':[-18,1],
  'Forest Hills':[12,4], 'Downtown Crossing':[10,2], 'Ruggles':[13,7],
  'South Station':[12,-3],
}
const regionLabels: Record<string,[number,number]> = {
  'Needham Heights':[-11,-6], 'West Roxbury':[-14,8], 'Canton Junction':[-12,-1],
  'Stoughton':[11,5], 'Forge Park/495':[11,12], 'Quincy Center':[-11,8],
  'Braintree':[11,2], 'Attleboro':[13,1], 'Providence':[12,3],
}

interface Props {
  data: Timetable
  report: Report
  selected: string
  pick: (id:string)=>void
  gained: string[]
}

export function StationMap({data, report, selected, pick, gained}:Props) {
  const hub = report.origin.id
  const change = !directOnly(hub)
  function view(city:boolean) {
    const xy = (p:number[]) => city
      ? [16+(p[0]!+71.176)*1320,28+(42.47-p[1]!)*1800] as const
      : [18+(p[0]!+71.5)*460,36+(42.465-p[1]!)*525] as const
    const labels = city?cityLabels:regionLabels
    return <svg viewBox="0 0 332 396" role="group" aria-label={city?'Central Boston':'Regional overview'}>
      <text className="map-heading" x="15" y="25">{city?'02   BOSTON DETAIL':'01   REGIONAL RAIL'}</text>
      {data.paths.filter(p=>p.parent===hub || (change && p.parent===interchange)).map((p,i)=><polyline key={i} className={p.route.startsWith('CR')?'rail':'subway'}
        points={p.points.map(pt=>xy(pt).join(',')).join(' ')}/>)}
      {!city && <g className="inset">
        <rect x="187" y="40" width="44" height="86" rx="3"/>
        <path d="M231 82h13"/>
        <text x="249" y="86">Detail 02</text>
      </g>}
      {data.stations.map(s=>{
        const delta = labels[s.name]
        if (!delta) return null
        const [dx,dy] = delta
        const [x,y] = xy(s.xy)
        const item = report.results.find(r=>r.station.id===s.id)
        const label = s.id===interchange?'Dtn. Crossing':s.name
        const text = <text x={dx} y={dy+4} textAnchor={dx<0?'end':'start'}>{label}</text>
        if (!item) return s.id===hub||(change && s.id===interchange)
          ? <g key={s.id} transform={`translate(${x},${y})`} className="hub"
              role="img" aria-label={(s.id===hub?'Board at ':'Transfer at ')+s.name}>
            {s.id===hub?<rect x="-6" y="-6" width="12" height="12"/>:<circle r="4"/>}{text}
          </g> : null
        const status = item.state==='Unknown'?'unknown':!feasible(item)?'miss':item.state==='Tight'?'tight':'fit'
        return <g key={s.id} role="button" tabIndex={0} aria-pressed={s.id===selected}
          aria-label={s.name+', '+item.state} transform={`translate(${x},${y})`}
          className={'station '+status} onClick={()=>pick(s.id)}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(s.id)}}}>
          <circle className="target" r="10"/>
          {gained.includes(s.id)&&<circle className="gain" r="8"/>}
          {status==='tight'?<path fill="currentColor" d="M0 -6 6 5H-6Z"/>:
            <circle r="5" fill={status==='fit'?'currentColor':'#122e30'} stroke="currentColor" strokeWidth="1.7"/>}
          {status==='miss'&&<path stroke="currentColor" strokeWidth="2" d="M-3 0H3"/>}
          {text}
        </g>
      })}
    </svg>
  }
  return <div className="map">
    <div className="panes">{view(false)}{view(true)}</div>
    <div className="key"><span>● Fits</span><span>▲ Tight</span><span>⊖ Misses</span><span>■ {report.origin.name}</span>{gained.length>0&&<span>◎ Gained</span>}</div>
  </div>
}
