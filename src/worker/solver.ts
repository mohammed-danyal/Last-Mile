import { compare, type Input } from './plan'
import type { Timetable } from '../domain/journeys'

let data: Timetable
self.onmessage = ({data: message}: MessageEvent<{data?:Timetable, input:Input, id:number}>) => {
  if (message.data) data = message.data
  try {
    self.postMessage({id:message.id, result:compare(data,message.input)})
  } catch (error) {
    self.postMessage({id:message.id,error:String(error)})
  }
}
