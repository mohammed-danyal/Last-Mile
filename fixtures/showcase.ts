import type { RunSheet } from '../src/domain/runSheet'

// Original agenda in docs/PRD.md §3. This example has no participant data.
export const showcase = {
  event: 'Wednesday project showcase',
  city: 'Boston',
  hub: 'Ruggles',
  originId: 'place-rugg',
  serviceDate: '2027-01-13',
  startMin: 19 * 60 + 20,
  activities: [
    { id: 'welcome', title: 'Welcome', durationMin: 10, required: true, fixed: 1160 },
    { id: 'keynote', title: 'Keynote', durationMin: 25, required: true, fixed: 1170 },
    { id: 'demos', title: 'Project demos', durationMin: 45, required: true, after: ['keynote'] },
    { id: 'networking', title: 'Networking', durationMin: 30, required: false, after: ['demos'] },
    { id: 'awards', title: 'Awards', durationMin: 10, required: true, after: ['demos'] },
  ],
} as const satisfies RunSheet
