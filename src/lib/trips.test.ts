import { describe, expect, it } from 'vitest'
import type { StudentPlan } from './studentOptimizer'
import {
  neighborSwap,
  studentPlanBudgetRows,
  tripBudgetAmounts,
  validateItineraryInput,
  validateTripPatch,
} from './trips'

const samplePlan: StudentPlan = {
  transport: { recordId: 't1', category: 'transport', title: 'Bus', tier: 'sample', lineCost: 3600, sourceName: null, lastVerifiedAt: null },
  stay: { recordId: 's1', category: 'accommodation', title: 'Hostel', tier: 'sample', lineCost: 1500, sourceName: null, lastVerifiedAt: null },
  food: { recordId: 'f1', category: 'food', title: 'Food', tier: 'sample', lineCost: 1200, sourceName: null, lastVerifiedAt: null },
  local: { recordId: 'l1', category: 'local_transport', title: 'Local', tier: 'sample', lineCost: 600, sourceName: null, lastVerifiedAt: null },
  activities: [{ recordId: 'a1', category: 'activities', title: 'Boat trip', tier: 'estimated', lineCost: 1000, sourceName: null, lastVerifiedAt: null }],
  guide: { recordId: 'g1', category: 'guide_service', title: 'Hills Walk', tier: 'verified', lineCost: 3000, sourceName: 'Guide service listing', lastVerifiedAt: '2026-12-01' },
  totalCost: 10900,
  perPerson: 3633,
  reserveBdt: 800,
  usableBudgetBdt: 7200,
  remainingBdt: 0,
  score: 0.8,
  scoreParts: { affordability: 1, time: 0.5, comfort: 0.5, value: 0.5 },
  rankReasonCode: 'cheapest',
  gaps: [],
}

describe('studentPlanBudgetRows', () => {
  it('maps plan lines onto DB categories and preserves the total', () => {
    const rows = studentPlanBudgetRows(samplePlan)
    expect(rows.map((r) => r.category)).toEqual([
      'transport',
      'accommodation',
      'food',
      'activities',
      'activities',
      'guide',
    ])
    expect(rows.reduce((sum, r) => sum + r.amount, 0)).toBe(samplePlan.totalCost)
  })

  it('omits absent optional lines', () => {
    const rows = studentPlanBudgetRows({ ...samplePlan, guide: null, activities: [] })
    expect(rows).toHaveLength(4)
    expect(rows.some((r) => r.category === 'guide')).toBe(false)
  })
})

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
