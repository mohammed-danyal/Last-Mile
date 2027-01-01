import { useEffect, useRef, useState } from 'react'
import type { Input, Plan } from '../worker/plan'
import type { Timetable } from '../domain/journeys'
import { loadSchedule, serviceDates, dateLabel } from './loadSchedule'

const calculationFailed = 'Calculation unavailable. Check that this browser allows workers and retry.'

export function usePlan(input: Input | null, day:string) {
  const [request,setRequest] = useState({day,repair:false})
  const [loaded,setLoaded] = useState<{request:typeof request, table:Timetable}>()
  const [failure,setFailure] = useState<{request:typeof request, message:string}>()
  // New request identity even on A → B → A. The last verified directory is
  // usable for editing during recovery, never for a different day's search.
  if (request.day!==day) setRequest({day,repair:false})
  const data = loaded?.request===request && loaded.table.date===day ? loaded.table : undefined
  const error = failure?.request===request ? failure.message : ''
  const [answer,setAnswer] = useState<{input:Input, plan:Plan}>()
  const setError = (message:string)=>setFailure({request,message})
  const worker = useRef<Worker | null>(null)
  const sequence = useRef(0)
  useEffect(()=>{
    if (!day) return
    if (!serviceDates.includes(day)) {
      setError('Unsupported service date. Choose January 13 or 16, 2027.')
      return
    }
    const unavailable = 'Schedule unavailable. Could not verify the '+dateLabel(day)+' timetable. Reconnect and retry on localhost or HTTPS.'
    const controller = new AbortController()
    const timer = setTimeout(()=>{controller.abort();setError(unavailable)},15000)
    loadSchedule(day,controller.signal,request.repair)
      .then(table=>{if (!controller.signal.aborted) setLoaded({request,table})})
      .catch(()=>{if (!controller.signal.aborted) setError(unavailable)})
      .finally(()=>clearTimeout(timer))
    return ()=>{controller.abort();clearTimeout(timer)}
  },[request])
  useEffect(()=>{
    if (!data) return
    try {
      const instance = new Worker(new URL('../worker/solver.ts',import.meta.url),{type:'module'})
      worker.current = instance
      sequence.current = 0
      return ()=>{instance.terminate();worker.current=null}
    } catch { setError(calculationFailed) }
  },[data])
  useEffect(()=>{
    const instance = worker.current
    if (!input || !data || !instance || error) return
    const id = ++sequence.current
    const timer = setTimeout(()=>setError(calculationFailed),15000)
    instance.onmessage = ({data:reply})=>{
      if (reply.id !== id) return
      clearTimeout(timer)
      if (reply.error || !reply.result) setError(calculationFailed)
      else setAnswer({input,plan:reply.result})
    }
    const fail = ()=>setError(calculationFailed)
    instance.addEventListener('error',fail)
    instance.addEventListener('messageerror',fail)
    try {instance.postMessage({id,input,data:id===1?data:undefined})}
    catch {setError(calculationFailed)}
    return ()=>{
      clearTimeout(timer)
      instance.onmessage = null
      instance.removeEventListener('error',fail)
      instance.removeEventListener('messageerror',fail)
    }
  },[input,data,error])
  function retry() {
    setAnswer(undefined)
    setRequest({day,repair:true})
  }
  return {data,directory:loaded?.table,plan:data && !error && answer?.input === input ? answer.plan : undefined,error,retry}
}
