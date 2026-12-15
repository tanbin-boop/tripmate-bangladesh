import { describe, expect, it } from 'vitest'
import { neighborSwap, validateItineraryInput, validateTripPatch } from './trips'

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
