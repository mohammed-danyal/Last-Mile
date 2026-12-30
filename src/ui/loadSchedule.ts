import snapshot from '../domain/snapshot.json'
import type { Timetable } from '../domain/journeys'

// Pin both files independently so even a rehashed replacement bundle fails.
export async function loadSchedule(signal: AbortSignal, retry: boolean): Promise<Timetable> {
  async function verified(name: keyof typeof snapshot) {
    const response = await fetch('/data/'+name+'.json'+(retry?'?repair=1':''), {
      signal, cache: retry ? 'reload' : 'no-cache',
    })
    if (!response.ok) throw Error('Missing schedule')
    const bytes = await response.arrayBuffer()
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('')
    if (hash !== snapshot[name]) throw Error('Schedule fingerprint mismatch')
    return JSON.parse(new TextDecoder().decode(bytes))
  }
  const [manifest, data] = await Promise.all([verified('manifest'), verified('rides')])
  if (manifest.schemaVersion !== 2 || manifest.date !== '2027-01-13' || data.date !== manifest.date ||
      data.origins.length !== Object.keys(manifest.origins).length ||
      data.origins.some((o:Timetable['origins'][number])=>o.destinations.length!==manifest.origins[o.id]) ||
      manifest.timezone !== 'America/New_York' || manifest.dataHash !== snapshot.rides ||
      manifest.counts.rides !== data.rides.length) throw Error('Incompatible timetable')
  return data
}
