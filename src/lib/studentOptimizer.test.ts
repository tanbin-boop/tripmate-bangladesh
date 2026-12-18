import { describe, expect, it } from 'vitest'
import type { GuideService } from './guideServices'
import type { PriceRecord } from './prices'
import { optimizeStudentBudget } from './studentOptimizer'

const NOW = new Date('2026-12-17T12:00:00Z')

function rec(overrides: Partial<PriceRecord> = {}): PriceRecord {
  return {
    id: 'r1',
    category: 'transport',
    subcategory: null,
    origin: 'Dhaka',
    destinationSlug: 'bandarban',
    providerName: null,
    title: 'Test fare',
    amountBdt: 600,
    unit: 'per_person',
    peopleCovered: 1,
    typicalHours: null,
    comfortLevel: null,
    sourceType: 'admin_verified',
    sourceName: 'test',
    sourceRef: null,
    verificationStatus: 'verified',
    submittedBy: null,
    verifiedBy: null,
    lastVerifiedAt: '2026-12-01T12:00:00Z',
    expiresAt: null,
    isActive: true,
    createdAt: null,
    ...overrides,
  }
}

/** Bus/hostel/food/local set from the brief-style example (3 travellers, 1 night). */
function baseRecords(): PriceRecord[] {
  return [
    rec({ id: 'bus', subcategory: 'bus', title: 'Bus', amountBdt: 600, typicalHours: 7, comfortLevel: 2 }),
    rec({ id: 'hostel', category: 'accommodation', subcategory: 'hostel', origin: null, title: 'Hostel room', amountBdt: 1500, unit: 'per_room_night', peopleCovered: 3 }),
    rec({ id: 'food', category: 'food', origin: null, title: 'Food', amountBdt: 200, unit: 'per_person_day' }),
    rec({ id: 'local', category: 'local_transport', origin: null, title: 'Local', amountBdt: 100, unit: 'per_person_day' }),
  ]
}

const baseInput = {
  origin: 'Dhaka',
  destinationSlug: 'bandarban',
  totalBudgetBdt: 8000,
  travellers: 3,
  nights: 1,
}

describe('reserve math (brief example)', () => {
  it('holds back 10% reserve: 8000 -> 800 reserve, 7200 usable', () => {
    const result = optimizeStudentBudget(baseInput, baseRecords(), [], NOW)
    expect(result.feasible).toBe(true)
    if (!result.feasible) return
    expect(result.reserveBdt).toBe(800)
    expect(result.usableBudgetBdt).toBe(7200)
    // bus RT 600x3x2=3600, room 1500x1x1=1500, food 200x3x2=1200, local 100x3x2=600
    expect(result.plan.totalCost).toBe(6900)
    expect(result.plan.remainingBdt).toBe(300)
    expect(result.plan.perPerson).toBe(2300)
    expect(result.plan.totalCost).toBeLessThanOrEqual(7200)
  })

  it('reserve is configurable to 0%', () => {
    const result = optimizeStudentBudget(
      { ...baseInput, totalBudgetBdt: 6900, reservePct: 0 },
      baseRecords(),
      [],
      NOW,
    )
    expect(result.feasible).toBe(true)
    if (!result.feasible) return
    expect(result.reserveBdt).toBe(0)
    expect(result.usableBudgetBdt).toBe(6900)
    expect(result.plan.totalCost).toBe(6900)
  })
})

describe('ranking', () => {
  it('cheapest feasible plan wins over a faster, pricier option', () => {
    const records = [
      ...baseRecords(),
      rec({ id: 'train', subcategory: 'train', title: 'Train', amountBdt: 900, typicalHours: 4, comfortLevel: 4 }),
    ]
    const result = optimizeStudentBudget({ ...baseInput, totalBudgetBdt: 20000 }, records, [], NOW)
    expect(result.feasible).toBe(true)
    if (!result.feasible) return
    expect(result.plan.transport.title).toBe('Bus')
    expect(result.plan.rankReasonCode).toBe('cheapest')
    expect(result.alternatives.some((a) => a.transport.title === 'Train')).toBe(true)
    const parts = result.plan.scoreParts
    expect(parts.affordability).toBe(1)
    expect(parts.time).toBe(0)
  })

  it('transport preference restricts the search when matches exist', () => {
    const records = [
      ...baseRecords(),
      rec({ id: 'train', subcategory: 'train', title: 'Train', amountBdt: 900, typicalHours: 4, comfortLevel: 4 }),
    ]
    const result = optimizeStudentBudget(
      { ...baseInput, totalBudgetBdt: 20000, preferences: { transportSubcategory: 'train' } },
      records,
      [],
      NOW,
    )
    expect(result.feasible).toBe(true)
    if (!result.feasible) return
    expect(result.plan.transport.title).toBe('Train')
  })

  it('is deterministic: same input yields identical output', () => {
    const a = optimizeStudentBudget({ ...baseInput, totalBudgetBdt: 20000 }, baseRecords(), [], NOW)
    const b = optimizeStudentBudget({ ...baseInput, totalBudgetBdt: 20000 }, baseRecords(), [], NOW)
    expect(a).toEqual(b)
  })
})

describe('infeasible outcomes', () => {
  it('over-budget: explains and computes the minimum supported budget', () => {
    const result = optimizeStudentBudget({ ...baseInput, totalBudgetBdt: 3000 }, baseRecords(), [], NOW)
    expect(result.feasible).toBe(false)
    if (result.feasible) return
    expect(result.reason).toBe('over-budget')
    // min required = 6900; with 10% reserve -> ceil(6900 / 0.9)
    expect(result.minimumSupportedBudgetBdt).toBe(Math.ceil(6900 / 0.9))
    expect(result.suggestions).toEqual([
      { code: 'reduce-nights', nights: 0 },
      {
        code: 'raise-budget',
        amountBdt: Math.ceil(6900 / 0.9),
        reservePctPoints: 10,
      },
    ])
  })

  it('missing required prices are reported, never invented', () => {
    const records = baseRecords().filter((r) => r.category !== 'food')
    const result = optimizeStudentBudget(baseInput, records, [], NOW)
    expect(result.feasible).toBe(false)
    if (result.feasible) return
    expect(result.reason).toBe('missing-data')
    expect(result.gaps).toContain('food')
    expect(result.suggestions).toEqual([{ code: 'missing-data', categories: ['food'] }])
    expect(result.minimumSupportedBudgetBdt).toBeNull()
  })

  it('zero or negative budgets are invalid', () => {
    for (const bad of [0, -100]) {
      const result = optimizeStudentBudget({ ...baseInput, totalBudgetBdt: bad }, baseRecords(), [], NOW)
      expect(result.feasible).toBe(false)
      if (result.feasible) return
      expect(result.reason).toBe('invalid-budget')
      expect(result.suggestions).toEqual([{ code: 'invalid-budget' }])
    }
  })
})

describe('group and duration edges', () => {
  it('room math: 5 travellers, 2-bed rooms, 2 nights -> 3 rooms x 2 nights', () => {
    const records = baseRecords().map((r) =>
      r.id === 'hostel' ? { ...r, peopleCovered: 2 } : r,
    )
    const result = optimizeStudentBudget(
      { origin: 'Dhaka', destinationSlug: 'bandarban', totalBudgetBdt: 60000, travellers: 5, nights: 2 },
      records,
      [],
      NOW,
    )
    expect(result.feasible).toBe(true)
    if (!result.feasible) return
    expect(result.plan.stay.lineCost).toBe(1500 * 3 * 2)
  })

  it('one traveller on a day trip stays feasible with zero stay cost', () => {
    const result = optimizeStudentBudget(
      { origin: 'Dhaka', destinationSlug: 'bandarban', totalBudgetBdt: 5000, travellers: 1, nights: 0 },
      baseRecords(),
      [],
      NOW,
    )
    expect(result.feasible).toBe(true)
    if (!result.feasible) return
    expect(result.plan.stay.lineCost).toBe(0)
    expect(result.plan.totalCost).toBeLessThanOrEqual(result.usableBudgetBdt)
  })

  it('optional guide line appears only when requested and priced', () => {
    const service: GuideService = {
      id: 'svc1', guide_id: 'g1', title: 'Hills Walk', description: null,
      pricing_type: 'per_person', price_bdt: 1000, duration_hours: null,
      min_people: 1, max_people: 10, included: [], excluded: [], is_active: true,
      created_at: '2026-12-01T12:00:00Z', updated_at: '2026-12-01T12:00:00Z',
    }
    const withGuide = optimizeStudentBudget(
      { ...baseInput, totalBudgetBdt: 20000, preferences: { includeGuide: true } },
      baseRecords(),
      [service],
      NOW,
    )
    expect(withGuide.feasible).toBe(true)
    if (!withGuide.feasible) return
    expect(withGuide.plan.guide?.lineCost).toBe(3000)

    const without = optimizeStudentBudget(
      { ...baseInput, totalBudgetBdt: 20000 },
      baseRecords(),
      [service],
      NOW,
    )
    expect(without.feasible).toBe(true)
    if (!without.feasible) return
    expect(without.plan.guide).toBeNull()
  })
})
