import { useState } from 'react'
import './copy.css'

export function CopySheet({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'pending' | 'copied' | 'manual'>('idle')
  async function copy() {
    setState('pending')
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return <div className="copy">
    <button disabled={state==='pending'} onClick={copy}>Copy run sheet</button>
    <span aria-live="polite">{state==='copied' ? ' Copied' : state==='manual' ? ' Select and copy the text below.' : ''}</span>
    {state==='manual' && <textarea aria-label="Run sheet to copy" readOnly rows={10}
      value={text} onFocus={e=>e.currentTarget.select()}/>}
    <small>Includes event, venue, activities and planned times. Destination selections and counts stay private.</small>
  </div>
}
