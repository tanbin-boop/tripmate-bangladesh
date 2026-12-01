import { describe, expect, it } from 'vitest'
import {
  formatBdt,
  parseItems,
  pricingTypeLabel,
  validateGuideService,
} from './guideServices'

const validService = {
  title: 'Sylhet tea garden day trip',
  priceBdt: 4500,
  durationHours: 8,
  minPeople: 1,
  maxPeople: 6,
}

describe('guide service helpers', () => {
  it('formats BDT prices', () => {
    expect(formatBdt(2500)).toBe('৳2,500')
    expect(formatBdt(0)).toBe('৳0')
    expect(formatBdt(Number.NaN)).toBe('৳0')
  })

  it('parses included and excluded items from commas or lines', () => {
    expect(parseItems('Transport, Lunch\nGuide fee, Lunch')).toEqual([
      'Transport',
      'Lunch',
      'Guide fee',
    ])
    expect(parseItems('  , \n ')).toEqual([])
  })

  it('accepts a valid service', () => {
    expect(validateGuideService(validService)).toBeNull()
  })

  it('requires a clear title', () => {
    expect(validateGuideService({ ...validService, title: 'Hi' })).toBe(
      'Give this service a clear title.',
    )
  })

  it('validates price, duration, and group size', () => {
    expect(validateGuideService({ ...validService, priceBdt: -1 })).toBe('Enter a price in BDT.')
    expect(validateGuideService({ ...validService, durationHours: 0 })).toBe(
      'Duration must be greater than zero.',
    )
    expect(validateGuideService({ ...validService, minPeople: 0 })).toBe(
      'Minimum group size must be at least 1.',
    )
    expect(validateGuideService({ ...validService, maxPeople: 0 })).toBe(
      'Maximum group size must be at least the minimum.',
    )
  })

  it('labels pricing types', () => {
    expect(pricingTypeLabel('half_day')).toBe('Half day')
    expect(pricingTypeLabel('per_person')).toBe('Per person')
  })
})
