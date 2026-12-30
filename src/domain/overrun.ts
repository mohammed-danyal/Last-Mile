import { feasible, type Report, type Search } from './journeys'

// The cohort and service day are fixed for this query. Compare each agenda
// with its own on-time result to isolate losses caused by the overrun.
function lost(start: Report, delayed: Report) {
  const remaining = new Set(delayed.results.filter(feasible).map(r => r.station.id))
  return start.results.filter(r => feasible(r) && !remaining.has(r.station.id))
    .map(r => r.station.name)
}

export function simulate(original: number, proposed: number, query: Search) {
  const baseline = query(original)
  const revision = query(proposed)
  return [0, 5, 10, 15].map(delay => {
    const before = query(original + delay)
    const after = query(proposed + delay)
    return {
      delay, before, after,
      originalLoss: lost(baseline, before),
      proposedLoss: lost(revision, after),
    }
  })
}
