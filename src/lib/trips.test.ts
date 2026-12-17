import { describe, expect, it } from 'vitest'
import { neighborSwap, tripBudgetAmounts, validateItineraryInput, validateTripPatch } from './trips'

describe('tripBudgetAmounts', () => {
  it('splits stay into accommodation + food with no loss', () => {
    for (const stay of [0, 1, 999, 10001, 123456]) {
      const rows = tripBudgetAmounts({ transport: 500, stay, local: 250 })
      const accommodation = rows.find((r) => r.category === 'accommodation')!.amount
      const food = rows.find((r) => r.category === 'food')!.amount
      expect(accommodation + food).toBe(stay)
    }
  })

  it('rows sum to transport + stay + local (the value saved as trips.budget)', () => {
    const rows = tripBudgetAmounts({ transport: 1234, stay: 10001, local: 777 })
    expect(rows.reduce((sum, r) => sum + r.amount, 0)).toBe(1234 + 10001 + 777)
    expect(rows).toHaveLength(4)
  })
})

describe('validateTripPatch', () => {
  it('accepts a valid patch', () => {
    expect(
      validateTripPatch({
        title: 'Sajek again',
        startDate: '2026-12-20',
        endDate: '2026-12-22',
        travellers: 3,
        status: 'planned',
      }),
    ).toBeNull()
  })

  it('rejects end before start, zero travellers, and bad status', () => {
    expect(validateTripPatch({ startDate: '2026-12-22', endDate: '2026-12-20' })).not.toBeNull()
    expect(validateTripPatch({ travellers: 0 })).not.toBeNull()
    expect(validateTripPatch({ status: 'bogus' as never })).not.toBeNull()
  })

  it('allows one-sided dates', () => {
    expect(validateTripPatch({ startDate: '2026-12-20' })).toBeNull()
  })
})

describe('validateItineraryInput', () => {
  it('requires a title, day ≥ 1, and non-negative cost', () => {
    expect(validateItineraryInput({ dayNumber: 1, title: 'Sunrise hike' })).toBeNull()
    expect(validateItineraryInput({ dayNumber: 1, title: ' ' })).not.toBeNull()
    expect(validateItineraryInput({ dayNumber: 0, title: 'X' })).not.toBeNull()
    expect(validateItineraryInput({ dayNumber: 1, title: 'X', cost: -1 })).not.toBeNull()
  })
})

describe('neighborSwap', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

  it('returns the adjacent pair for up/down', () => {
    expect(neighborSwap(items, 'b', 'up')?.map((i) => i.id)).toEqual(['a', 'b'])
    expect(neighborSwap(items, 'b', 'down')?.map((i) => i.id)).toEqual(['b', 'c'])
  })

  it('returns null at boundaries and for unknown ids', () => {
    expect(neighborSwap(items, 'a', 'up')).toBeNull()
    expect(neighborSwap(items, 'c', 'down')).toBeNull()
    expect(neighborSwap(items, 'zzz', 'up')).toBeNull()
  })
})
