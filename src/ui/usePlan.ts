import { useEffect, useRef, useState } from 'react'
import type { Input, Plan } from '../worker/plan'
import type { Timetable } from '../domain/journeys'
import { loadSchedule } from './loadSchedule'

const unavailable = 'Schedule unavailable. Could not verify the January 13 timetable. Reconnect and retry on localhost or HTTPS.'
const calculationFailed = 'Calculation unavailable. Check that this browser allows workers and retry.'

export function usePlan(input: Input | null) {
  const [data,setData] = useState<Timetable>()
  const [answer,setAnswer] = useState<{input:Input, plan:Plan}>()
  const [error,setError] = useState('')
  const [attempt,setAttempt] = useState(0)
  const worker = useRef<Worker | null>(null)
  const sequence = useRef(0)
  useEffect(()=>{
    const controller = new AbortController()
    const timer = setTimeout(()=>{controller.abort();setError(unavailable)},15000)
    loadSchedule(controller.signal,attempt>0)
      .then(value=>{if (!controller.signal.aborted) setData(value)})
      .catch(()=>{if (!controller.signal.aborted) setError(unavailable)})
      .finally(()=>clearTimeout(timer))
    return ()=>{controller.abort();clearTimeout(timer)}
  },[attempt])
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
    setData(undefined)
    setError('')
    setAttempt(n=>n+1)
  }
  return {data,plan:!error && answer?.input === input ? answer.plan : undefined,error,retry}
}
