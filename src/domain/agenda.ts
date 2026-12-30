import type { Search } from './journeys'
import { rowsFor, type RunSheet, type Activity } from './runSheet'

export function finish(sheet: RunSheet) {
  return rowsFor(sheet).filter(a => a.required).at(-1)!.end
}

export function validate(sheet: RunSheet) {
  const items = sheet.activities
  if (items.length < 2 || items.length > 8) return 'Include 2 to 8 activities.'
  if (!items.some(a=>a.required)) return 'Make at least one activity required.'
  const ids = new Set(items.map(a=>a.id))
  if (ids.size !== items.length) return 'Each activity needs a unique ID.'
  if (items.some(a=>!a.title.trim() || !Number.isInteger(a.durationMin) || a.durationMin < 1))
    return 'Give every activity a name and a positive whole number of minutes.'
  const rows = rowsFor(sheet)
  if (!Number.isInteger(sheet.startMin) || sheet.startMin < 1020 || rows.at(-1)!.end > 1380)
    return 'Keep the booking between 5 PM and 11 PM.'
  if (items.some(a=>a.after?.some(k=>!ids.has(k)))) return 'Remove the missing prerequisite.'
  const done = new Set<string>()
  while (done.size < items.length) {
    const next = items.find(a=>!done.has(a.id) && !a.after?.some(k=>!done.has(k)))
    if (!next) return 'Remove the circular prerequisite.'
    done.add(next.id)
  }
  const placed = new Set<string>()
  for (const row of rows) {
    if (row.fixed !== undefined && row.start !== row.fixed) return row.title + ' conflicts with its fixed start.'
    if (row.after?.some(k=>!placed.has(k))) return 'Place prerequisites before ' + row.title + '.'
    placed.add(row.id)
  }
  return ''
}

export function optimize(sheet: RunSheet, query: Search) {
  const error = validate(sheet)
  if (error) throw Error(error)
  const original = finish(sheet)
  const items = sheet.activities
  const score = (release: number) => [query(release).fits,query(release+10).fits] as const
  const base = score(original)
  let best = base, bestPairs = 0, bestKey = '', order = items
  let examined = 0
  const selected = new Set<string>()
  const prefix: Activity[] = []
  function visit(minute: number, release: number, pairs: number) {
    if (prefix.length === items.length) {
      examined++
      const result = score(release)
      const benefit = result[0] - best[0] || result[1] - best[1]
      if (benefit < 0 || (benefit === 0 && pairs > bestPairs)) return
      const key = JSON.stringify(prefix.map(a=>a.id))
      if (benefit === 0 && pairs === bestPairs && key >= bestKey) return
      order = prefix.slice()
      best = result
      bestPairs = pairs
      bestKey = key
      return
    }
    for (const [i,a] of items.entries()) {
      if (selected.has(a.id) || (a.fixed !== undefined && a.fixed !== minute) ||
        a.after?.some(id=>!selected.has(id))) continue
      // An item jumping in front of an earlier, unplaced item reverses that pair.
      let jumps = 0
      for (let j=0;j<i;j++) if (!selected.has(items[j]!.id)) jumps++
      prefix.push(a)
      selected.add(a.id)
      const end = minute + a.durationMin
      visit(end, a.required ? end : release, pairs + jumps)
      prefix.pop()
      selected.delete(a.id)
    }
  }
  if (query(original).known) visit(sheet.startMin, sheet.startMin, 0)
  return {proposed:{...sheet,activities:order}, examined, changed:bestPairs>0, pairs:bestPairs}
}
