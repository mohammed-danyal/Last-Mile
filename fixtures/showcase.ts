import type { RunSheet } from '../src/domain/runSheet'

// Original agenda in docs/PRD.md §3. This example has no participant data.
export const showcase = {
  event: 'Wednesday project showcase',
  city: 'Boston',
  hub: 'Ruggles',
  serviceDate: '2027-01-13',
  startMin: 19 * 60 + 20,
  activities: [
    { id: 'welcome', title: 'Welcome', durationMin: 10, required: true },
    { id: 'keynote', title: 'Keynote', durationMin: 25, required: true },
    { id: 'demos', title: 'Project demos', durationMin: 45, required: true },
    { id: 'networking', title: 'Networking', durationMin: 30, required: false },
    { id: 'awards', title: 'Awards', durationMin: 10, required: true },
  ],
} as const satisfies RunSheet
