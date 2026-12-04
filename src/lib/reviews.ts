import { supabase } from './supabase'

export type GuideReview = {
  id: string
  booking_id: string
  guide_id: string
  rating: number
  comment: string | null
  reviewer_name: string | null
  status: 'published' | 'hidden' | 'removed'
  created_at: string
}

export type ReviewSummary = {
  count: number
  average: number
}

export function summarizeReviews(reviews: GuideReview[]): ReviewSummary {
  if (reviews.length === 0) return { count: 0, average: 0 }

  const total = reviews.reduce((sum, review) => sum + review.rating, 0)
  return {
    count: reviews.length,
    average: Math.round((total / reviews.length) * 10) / 10,
  }
}

export function validateReview(rating: number, comment: string) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return 'Choose a rating from 1 to 5.'
  }
  if (comment.trim().length > 1200) {
    return 'Keep your review under 1,200 characters.'
  }
  return null
}

export function formatReviewDate(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function firstReview(data: unknown) {
  if (Array.isArray(data)) return (data[0] as GuideReview | undefined) ?? null
  return (data as GuideReview | null) ?? null
}

function reviewError(error: { message?: string } | null, fallback: string) {
  const message = error?.message?.toLowerCase() ?? ''
  const known = [
    'review this booking',
    'after it is completed',
    'rating from 1 to 5',
    'already reviewed this booking',
  ]

  return known.some((item) => message.includes(item)) ? (error?.message ?? fallback) : fallback
}

export async function fetchGuideReviews(guideId: string) {
  const { data, error } = await supabase
    .from('reviews')
    .select('id,booking_id,guide_id,rating,comment,reviewer_name,status,created_at')
    .eq('guide_id', guideId)
    .eq('status', 'published')
    .order('created_at', { ascending: false })

  if (error) {
    return { data: [] as GuideReview[], error: 'Could not load reviews.' }
  }

  return { data: data as GuideReview[], error: null }
}

export async function submitGuideReview(
  bookingId: string,
  rating: number,
  comment: string,
) {
  const { data, error } = await supabase.rpc('submit_guide_review', {
    p_booking_id: bookingId,
    p_rating: rating,
    p_comment: comment.trim() || null,
  })

  const review = firstReview(data)

  if (error || !review) {
    return {
      data: null,
      error: reviewError(error, 'Could not save your review. Please try again.'),
    }
  }

  return { data: review, error: null }
}
