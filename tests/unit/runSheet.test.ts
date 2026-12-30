import { describe, expect, it } from 'vitest'
import { showcase } from '../../fixtures/showcase'
import { displayTime, rowsFor } from '../../src/domain/runSheet'

describe('Wednesday project showcase', () => {
  it('matches the five contiguous blocks and booking in the approved run sheet', () => {
    const rows = rowsFor(showcase)
    expect(rows.map(r => [r.id, displayTime(r.start, true), displayTime(r.end, true)])).toEqual([
      ['welcome', '19:20', '19:30'],
      ['keynote', '19:30', '19:55'],
      ['demos', '19:55', '20:40'],
      ['networking', '20:40', '21:10'],
      ['awards', '21:10', '21:20'],
    ])
    expect(rows.filter(r => !r.required).map(r => r.id)).toEqual(['networking'])
    expect(rows.reduce((total, r) => total + r.durationMin, 0)).toBe(120)
  })

  it('keeps the provided order and duration for a different fixture', () => {
    const rows = rowsFor({
      ...showcase, startMin: 11 * 60 + 55, activities: [
        { id: 'intro', title: 'Intro', durationMin: 5, required: true },
        { id: 'break', title: 'Break', durationMin: 15, required: false },
      ],
    })
    expect(rows.map(r => displayTime(r.end, false))).toEqual(['12:00 PM', '12:15 PM'])
  })

  it.each([
    [0, '12:00 AM', '00:00'],
    [9 * 60 + 3, '9:03 AM', '09:03'],
    [21 * 60 + 20, '9:20 PM', '21:20'],
  ] as const)('formats local minute %i in both clock styles', (minutes, standard, military) => {
    expect(displayTime(minutes, false)).toBe(standard)
    expect(displayTime(minutes, true)).toBe(military)
  })
})
