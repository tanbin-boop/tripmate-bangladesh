import { describe, expect, it } from 'vitest'
import type { GuideService } from './guideServices'
import {
  guideOptions,
  lineCost,
  priceOptions,
  pricePayload,
  submissionPayload,
  tierOf,
  tripSearchLines,
  validatePriceInput,
  verificationPatch,
  type PriceFormInput,
  type PriceRecord,
} from './prices'

const validForm: PriceFormInput = {
  category: 'transport',
  subcategory: 'bus',
  origin: 'Dhaka',
  destinationSlug: 'bandarban',
  providerName: 'Example Paribahan',
  title: 'Dhaka to Bandarban bus',
  amountBdt: '850',
  unit: 'per_person',
  peopleCovered: '1',
  typicalHours: '11',
  comfortLevel: '3',
  sourceType: 'official',
  sourceName: 'Published fare chart',
  sourceRef: '',
  expiresAt: '',
}

describe('validatePriceInput', () => {
  it('accepts a complete valid form, including a zero amount', () => {
    expect(validatePriceInput(validForm)).toBeNull()
    expect(validatePriceInput({ ...validForm, amountBdt: '0', typicalHours: '', comfortLevel: '' })).toBeNull()
  })

  it('rejects missing title and bad numbers', () => {
    expect(validatePriceInput({ ...validForm, title: '  ' })).not.toBeNull()
    expect(validatePriceInput({ ...validForm, amountBdt: '-5' })).not.toBeNull()
    expect(validatePriceInput({ ...validForm, amountBdt: '10.5' })).not.toBeNull()
    expect(validatePriceInput({ ...validForm, amountBdt: 'abc' })).not.toBeNull()
    expect(validatePriceInput({ ...validForm, peopleCovered: '0' })).not.toBeNull()
    expect(validatePriceInput({ ...validForm, comfortLevel: '6' })).not.toBeNull()
    expect(validatePriceInput({ ...validForm, typicalHours: '-1' })).not.toBeNull()
  })
})

describe('pricePayload', () => {
  it('trims text, nulls empties, and rounds the amount', () => {
    const payload = pricePayload({ ...validForm, title: '  Bus fare  ', subcategory: '', sourceRef: '  ' })
    expect(payload.title).toBe('Bus fare')
    expect(payload.subcategory).toBeNull()
    expect(payload.source_ref).toBeNull()
    expect(payload.amount_bdt).toBe(850)
    expect(payload.people_covered).toBe(1)
    expect(payload.expires_at).toBeNull()
  })
})

describe('verificationPatch', () => {
  it('verify stamps verifier and date; outdate/reject only change status', () => {
    const verify = verificationPatch('verify', 'admin-1', NOW)
    expect(verify.verification_status).toBe('verified')
    expect(verify.verified_by).toBe('admin-1')
    expect(verify.last_verified_at).toBe(NOW.toISOString())
    expect(verificationPatch('outdate', 'admin-1', NOW)).toEqual({ verification_status: 'outdated' })
    expect(verificationPatch('reject', 'admin-1', NOW)).toEqual({ verification_status: 'rejected' })
  })
})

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
    amountBdt: 1000,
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

describe('lineCost unit math', () => {
  it('per_person and per_person_round_trip scale by travellers', () => {
    expect(lineCost({ unit: 'per_person', amountBdt: 1000, peopleCovered: 1 }, 3, 2)).toBe(3000)
    expect(lineCost({ unit: 'per_person_round_trip', amountBdt: 1500, peopleCovered: 1 }, 2, 2)).toBe(3000)
  })

  it('per_room_night multiplies rooms (ceil by beds) by nights', () => {
    // 5 travellers in 2-bed rooms = 3 rooms x 2 nights x 1200
    expect(lineCost({ unit: 'per_room_night', amountBdt: 1200, peopleCovered: 2 }, 5, 2)).toBe(7200)
    expect(lineCost({ unit: 'per_room_night', amountBdt: 1200, peopleCovered: 4 }, 4, 1)).toBe(1200)
    expect(lineCost({ unit: 'per_room_night', amountBdt: 1200, peopleCovered: 2 }, 5, 0)).toBe(0)
  })

  it('per_person_night and per_person_day scale by travellers and time', () => {
    expect(lineCost({ unit: 'per_person_night', amountBdt: 800, peopleCovered: 1 }, 4, 2)).toBe(6400)
    // 2 nights = 3 days of food
    expect(lineCost({ unit: 'per_person_day', amountBdt: 300, peopleCovered: 1 }, 3, 2)).toBe(2700)
  })

  it('per_trip is flat; per_group ceilings by people covered', () => {
    expect(lineCost({ unit: 'per_trip', amountBdt: 5000, peopleCovered: 1 }, 9, 3)).toBe(5000)
    expect(lineCost({ unit: 'per_group', amountBdt: 4000, peopleCovered: 4 }, 9, 1)).toBe(12000)
    expect(lineCost({ unit: 'per_group', amountBdt: 4000, peopleCovered: 4 }, 4, 1)).toBe(4000)
  })

  it('sanitizes degenerate counts instead of producing Infinity/NaN', () => {
    expect(lineCost({ unit: 'per_person', amountBdt: 1000, peopleCovered: 1 }, 0, 2)).toBe(1000)
    expect(lineCost({ unit: 'per_person', amountBdt: 1000, peopleCovered: 1 }, NaN, 2)).toBe(1000)
    expect(lineCost({ unit: 'per_person_day', amountBdt: 300, peopleCovered: 1 }, 2, NaN)).toBe(600)
  })
})

describe('tierOf', () => {
  it('fresh verified prices are verified; old ones go stale by category window', () => {
    expect(tierOf(rec(), NOW)).toBe('verified')
    expect(tierOf(rec({ lastVerifiedAt: '2026-05-31T12:00:00Z' }), NOW)).toBe('stale') // 200d transport
    expect(tierOf(rec({ category: 'accommodation', lastVerifiedAt: '2026-05-31T12:00:00Z' }), NOW)).toBe('verified')
    expect(tierOf(rec({ category: 'accommodation', lastVerifiedAt: '2025-11-12T12:00:00Z' }), NOW)).toBe('stale') // 400d
  })

  it('expired verified prices degrade to estimated', () => {
    expect(tierOf(rec({ expiresAt: '2026-12-01' }), NOW)).toBe('estimated')
    expect(tierOf(rec({ expiresAt: '2027-01-01' }), NOW)).toBe('verified')
  })

  it('fixtures and historical prices never claim verified', () => {
    expect(tierOf(rec({ sourceType: 'fixture', verificationStatus: 'sample' }), NOW)).toBe('sample')
    expect(tierOf(rec({ verificationStatus: 'sample' }), NOW)).toBe('sample')
    expect(tierOf(rec({ sourceType: 'historical' }), NOW)).toBe('estimated')
  })

  it('pending, rejected, and inactive records are unusable', () => {
    expect(tierOf(rec({ verificationStatus: 'pending' }), NOW)).toBeNull()
    expect(tierOf(rec({ verificationStatus: 'rejected' }), NOW)).toBeNull()
    expect(tierOf(rec({ isActive: false }), NOW)).toBeNull()
  })

  it('verified without a verification date cannot prove freshness', () => {
    expect(tierOf(rec({ lastVerifiedAt: null }), NOW)).toBe('stale')
    expect(tierOf(rec({ verificationStatus: 'outdated' }), NOW)).toBe('stale')
  })

  it('admin-verified fixtures promote out of the sample tier', () => {
    expect(
      tierOf(rec({ sourceType: 'fixture', verificationStatus: 'verified' }), NOW),
    ).toBe('verified')
    expect(
      tierOf(rec({ sourceType: 'fixture', verificationStatus: 'outdated' }), NOW),
    ).toBe('stale')
  })

  it('admin-approved community submissions can reach verified', () => {
    expect(tierOf(rec({ sourceType: 'community', submittedBy: 'u1' }), NOW)).toBe('verified')
  })
})

describe('priceOptions', () => {
  const query = { origin: 'Dhaka', destinationSlug: 'bandarban', travellers: 3, nights: 2 }

  it('filters by destination and route, keeps generic transport', () => {
    const records = [
      rec({ id: 'ok' }),
      rec({ id: 'wrong-dest', destinationSlug: 'sylhet' }),
      rec({ id: 'wrong-origin', origin: 'Chattogram' }),
      rec({ id: 'generic', origin: null }),
    ]
    const { options } = priceOptions(records, query, NOW)
    expect(options.transport?.map((o) => o.recordId)).toEqual(['generic', 'ok'])
  })

  it('orders by tier before price, then by cost', () => {
    const records = [
      rec({ id: 'sample-cheap', sourceType: 'fixture', verificationStatus: 'sample', amountBdt: 100 }),
      rec({ id: 'verified-expensive', amountBdt: 900 }),
      rec({ id: 'verified-cheap', amountBdt: 500 }),
    ]
    const { options } = priceOptions(records, query, NOW)
    expect(options.transport?.map((o) => o.recordId)).toEqual([
      'verified-cheap',
      'verified-expensive',
      'sample-cheap',
    ])
    expect(options.transport?.[0].lineCost).toBe(1500)
    expect(options.transport?.[0].perPerson).toBe(500)
  })

  it('reports required-category gaps only', () => {
    const records = [rec(), rec({ id: 's', category: 'accommodation' })]
    const { gaps } = priceOptions(records, query, NOW)
    expect(gaps).toEqual(['food', 'local_transport'])
    expect(gaps).not.toContain('activities')
  })
})

describe('tripSearchLines', () => {
  const query = { origin: 'Dhaka', destinationSlug: 'coxs-bazar', travellers: 2, nights: 3 }
  const fallback = { transportFromDhaka: 1600, perPersonPerNight: 1800 }

  it('uses legacy base-fare math when no records exist', () => {
    const lines = tripSearchLines([], query, fallback, NOW)
    expect(lines.transport).toBe(3200)
    expect(lines.stay).toBe(1800 * 3 * 2)
    expect(lines.local).toBe(Math.round(1800 * 3 * 2 * 0.18))
    expect(lines.total).toBe(lines.transport + lines.stay + lines.local)
  })

  it('applies the non-Dhaka origin factor only to fallback transport', () => {
    const lines = tripSearchLines([], { ...query, origin: 'Sylhet' }, fallback, NOW)
    expect(lines.transport).toBe(Math.round(1600 * 2 * 1.12))
  })

  it('prefers engine records, including per-room-night stay math', () => {
    const records = [
      rec({ id: 't', amountBdt: 700, destinationSlug: 'coxs-bazar' }),
      rec({
        id: 's',
        category: 'accommodation',
        origin: null,
        amountBdt: 2000,
        unit: 'per_room_night',
        peopleCovered: 2,
        destinationSlug: 'coxs-bazar',
      }),
    ]
    const lines = tripSearchLines(
      records,
      { origin: 'Dhaka', destinationSlug: 'coxs-bazar', travellers: 3, nights: 2 },
      fallback,
      NOW,
    )
    expect(lines.transport).toBe(2100)
    expect(lines.stay).toBe(2000 * 2 * 2)
    expect(lines.local).toBe(Math.round(8000 * 0.18))
    expect(lines.total).toBe(lines.transport + lines.stay + lines.local)
  })
})

describe('submissionPayload', () => {
  it('forces community/pending/submitter and strips verifier fields', () => {
    const payload = submissionPayload(
      { ...validForm, sourceType: 'official' },
      'user-1',
    )
    expect(payload.source_type).toBe('community')
    expect(payload.verification_status).toBe('pending')
    expect(payload.submitted_by).toBe('user-1')
    expect(payload.verified_by).toBeNull()
    expect(payload.last_verified_at).toBeNull()
    expect(payload.amount_bdt).toBe(850)
  })
})

describe('guideOptions adapter', () => {
  const base: GuideService = {
    id: 'svc1',
    guide_id: 'g1',
    title: 'Hills Walk',
    description: null,
    pricing_type: 'per_person',
    price_bdt: 2500,
    duration_hours: null,
    min_people: 1,
    max_people: 10,
    included: [],
    excluded: [],
    is_active: true,
    created_at: '2026-12-01T12:00:00Z',
    updated_at: '2026-12-01T12:00:00Z',
  }

  it('prices per-person services by group and flat services once', () => {
    const perPerson = guideOptions([base], 3, NOW)
    expect(perPerson[0].lineCost).toBe(7500)
    expect(perPerson[0].tier).toBe('verified')
    expect(perPerson[0].category).toBe('guide_service')

    const flat = guideOptions([{ ...base, pricing_type: 'full_day', price_bdt: 6000 }], 8, NOW)
    expect(flat[0].lineCost).toBe(6000)
  })

  it('hourly services cost price x listed duration; inactive excluded', () => {
    const hourly = guideOptions(
      [{ ...base, pricing_type: 'hourly', price_bdt: 500, duration_hours: 4 }],
      2,
      NOW,
    )
    expect(hourly[0].lineCost).toBe(2000)
    expect(guideOptions([{ ...base, is_active: false }], 2, NOW)).toEqual([])
  })
})
