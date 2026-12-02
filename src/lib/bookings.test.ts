import { describe, expect, it } from 'vitest'
import {
  bookingStatusLabel,
  bookingStatusTone,
  bookingTotal,
  formatBookingDateRange,
  validateBookingRequest,
} from './bookings'

const service = {
  min_people: 1,
  max_people: 4,
  pricing_type: 'per_person' as const,
  price_bdt: 2500,
}

describe('booking helpers', () => {
  it('multiplies per-person pricing by the group size', () => {
    expect(bookingTotal(service, 3)).toBe(7500)
    expect(
      bookingTotal({ pricing_type: 'full_day', price_bdt: 6000 }, 3),
    ).toBe(6000)
  })

  it('formats single-day and multi-day ranges', () => {
    expect(formatBookingDateRange('2026-12-05', '2026-12-05')).toBe('5 Dec 2026')
    expect(formatBookingDateRange('2026-12-05', '2026-12-07')).toBe(
      '5 Dec 2026 – 7 Dec 2026',
    )
  })

  it('validates dates and group size', () => {
    expect(
      validateBookingRequest(
        { service, startDate: '2026-12-01', endDate: '2026-12-01', travellers: 2 },
        '2026-12-01',
      ),
    ).toBeNull()
    expect(
      validateBookingRequest(
        { service, startDate: '2026-11-30', endDate: '2026-12-01', travellers: 2 },
        '2026-12-01',
      ),
    ).toContain('today onward')
    expect(
      validateBookingRequest(
        { service, startDate: '2026-12-02', endDate: '2026-12-01', travellers: 2 },
        '2026-12-01',
      ),
    ).toContain('end date')
    expect(
      validateBookingRequest(
        { service, startDate: '2026-12-01', endDate: '2026-12-01', travellers: 5 },
        '2026-12-01',
      ),
    ).toContain('up to 4')
  })

  it('labels and tones every booking status', () => {
    expect(bookingStatusLabel('pending')).toBe('Pending')
    expect(bookingStatusLabel('rejected')).toBe('Declined')
    expect(bookingStatusTone('pending')).toContain('text-[#8a5a00]')
    expect(bookingStatusTone('accepted')).toContain('text-forest')
    expect(bookingStatusTone('cancelled')).toContain('text-clay')
  })
})
