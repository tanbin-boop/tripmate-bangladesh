import { describe, expect, it } from 'vitest'
import {
  buildMonthGrid,
  formatDateKey,
  fromDateKey,
  monthLabel,
  startOfMonth,
  toDateKey,
} from './calendar'

describe('calendar helpers', () => {
  it('formats local dates without timezone drift', () => {
    expect(toDateKey(new Date(2026, 11, 1))).toBe('2026-12-01')
    expect(toDateKey(fromDateKey('2026-12-01'))).toBe('2026-12-01')
  })

  it('labels months and readable dates', () => {
    expect(monthLabel(new Date(2026, 11, 1))).toBe('December 2026')
    expect(formatDateKey('2026-12-01')).toBe('1 Dec 2026')
  })

  it('normalises a date to the first day of its month', () => {
    expect(toDateKey(startOfMonth(new Date(2026, 11, 18)))).toBe('2026-12-01')
  })

  it('builds a six-week grid for December 2026', () => {
    const cells = buildMonthGrid(new Date(2026, 11, 1))
    const days = cells.filter((cell) => cell !== null)

    expect(cells).toHaveLength(42)
    expect(days).toHaveLength(31)
    expect(days[0]?.key).toBe('2026-12-01')
    expect(days[30]?.key).toBe('2026-12-31')
    expect(cells[0]).toBeNull()
    expect(cells[1]).toBeNull()
    expect(cells[2]?.key).toBe('2026-12-01')
  })
})
