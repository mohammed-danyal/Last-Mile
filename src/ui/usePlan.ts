import { useEffect, useRef, useState } from 'react'
import type { Input, Plan } from '../worker/plan'
import type { Timetable } from '../domain/journeys'

export function usePlan(input: Input) {
  const [data,setData] = useState<Timetable>()
  const [answer,setAnswer] = useState<{input:Input, plan:Plan}>()
  const [error,setError] = useState('')
  const worker = useRef<Worker | null>(null)
  const sequence = useRef(0)
  useEffect(()=>{
    const controller = new AbortController()
    fetch('/data/rides.json',{signal:controller.signal}).then(r=>r.json()).then(setData)
      .catch(()=>{if (!controller.signal.aborted) setError('Schedule unavailable.')})
    return ()=>controller.abort()
  },[])
  useEffect(()=>{
    if (!data) return
    const instance = new Worker(new URL('../worker/solver.ts',import.meta.url),{type:'module'})
    worker.current = instance
    return ()=>instance.terminate()
  },[data])
  useEffect(()=>{
    if (!data || !worker.current) return
    const id = ++sequence.current
    worker.current.onmessage = ({data:reply})=>{
      if (reply.id !== id) return
      setError(reply.error || '')
      if (reply.result) setAnswer({input,plan:reply.result})
    }
    worker.current.onerror = ()=>setError('Calculation unavailable.')
    worker.current.postMessage({id,input,data:id===1?data:undefined})
  },[input,data])
  return {data,plan:answer?.input === input ? answer.plan : undefined,error}
}
