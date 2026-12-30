export interface Activity {
  id: string
  title: string
  durationMin: number
  required: boolean
  fixed?: number
  after?: readonly string[]
}

// A display fixture already in program order. Times are local minutes from midnight.
export interface RunSheet {
  event: string
  venue?: string
  originId: string
  hub: string
  city: string
  serviceDate: string
  startMin: number
  activities: readonly Activity[]
}

export function displayTime(minutes: number, use24Hour: boolean): string {
  const h = Math.floor(minutes / 60) % 24
  const mm = String(minutes % 60).padStart(2, '0')
  return (use24Hour
    ? `${String(h).padStart(2, '0')}:${mm}`
    : `${h % 12 || 12}:${mm} ${h >= 12 ? 'PM' : 'AM'}`) + (minutes >= 1440 ? ' +1' : '')
}

// Lay out the provided blocks without moving, optimizing or reading transit data.
export function rowsFor(sheet: RunSheet) {
  let next = sheet.startMin
  return sheet.activities.map(activity => {
    const start = next
    next += activity.durationMin
    return { ...activity, start, end: next }
  })
}
