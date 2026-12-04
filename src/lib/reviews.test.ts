import { describe, expect, it } from 'vitest'
import { summarizeReviews, validateReview } from './reviews'
import type { GuideReview } from './reviews'

function review(rating: number): GuideReview {
  return {
    id: `review-${rating}`,
    booking_id: `booking-${rating}`,
    guide_id: 'guide-1',
    rating,
    comment: null,
    reviewer_name: 'Traveller',
    status: 'published',
    created_at: '2026-12-02T10:00:00Z',
  }
}

describe('review helpers', () => {
  it('summarises ratings with one decimal place', () => {
    expect(summarizeReviews([])).toEqual({ count: 0, average: 0 })
    expect(summarizeReviews([review(5), review(4), review(4)])).toEqual({
      count: 3,
      average: 4.3,
    })
  })

  it('validates the rating and comment length', () => {
    expect(validateReview(5, 'Excellent local knowledge.')).toBeNull()
    expect(validateReview(0, '')).toContain('1 to 5')
    expect(validateReview(6, '')).toContain('1 to 5')
    expect(validateReview(5, 'x'.repeat(1201))).toContain('1,200')
  })
})
