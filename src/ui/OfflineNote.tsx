import { useEffect, useState } from 'react'

export function OfflineNote() {
  const [note,setNote] = useState('Preparing the offline timetable…')
  useEffect(()=>{
    let active = true
    async function install() {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'})
        if (!registration.active && registration.installing) {
          const worker = registration.installing
          worker.addEventListener('statechange',()=>{
            if (active && worker.state==='redundant') setNote('Offline setup failed. Reconnect and reload.')
          })
        }
        await navigator.serviceWorker.ready
        if (active) setNote('Available offline on this device. Reloading restores the example agenda.')
      } catch {
        if (active) setNote('Offline storage unavailable. Keep this tab open.')
      }
    }
    void install()
    return ()=>{active=false}
  },[])
  return <p aria-live="polite">{note}</p>
}
