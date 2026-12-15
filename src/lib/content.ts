import { supabase } from './supabase'
import { guideNameMap } from './admin'
import { validateAvatarFile } from './avatar'

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function parseHighlights(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export type DestinationInput = {
  slug: string
  name: string
  category: string
  description: string | null
  location: string | null
  image_url: string | null
  image_alt: string | null
  best_time: string | null
  starting_from: number | null
  per_person_per_night: number | null
  transport_from_dhaka: number | null
  highlights: string[]
  featured: boolean
}

export type AdminDestination = DestinationInput & { id: string; created_at: string }

export function validateDestinationInput(input: Partial<DestinationInput>): string | null {
  if (!input.name?.trim()) return 'Enter a destination name.'
  if (!input.slug?.trim()) return 'Enter a URL slug (or let it auto-fill from the name).'
  if (!input.category?.trim()) return 'Choose a category.'

  for (const field of ['starting_from', 'per_person_per_night', 'transport_from_dhaka'] as const) {
    const value = input[field]
    if (value != null && (Number.isNaN(value) || value < 0)) {
      return 'Prices cannot be negative.'
    }
  }

  return null
}

export type ReviewRow = {
  id: string
  booking_id: string
  guide_id: string
  traveler_id: string
  rating: number
  comment: string | null
  reviewer_name: string | null
  status: 'published' | 'hidden' | 'removed'
  created_at: string
}

export type AdminReview = ReviewRow & { guideName: string }

export async function fetchAdminDestinations() {
  const { data, error } = await supabase
    .from('destinations')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    return { data: null, error: 'Could not load destinations. Try again.' }
  }
  return { data: (data ?? []) as AdminDestination[], error: null }
}

function toRow(input: DestinationInput) {
  return {
    // Manual slugs are normalized so public URLs stay clean.
    slug: slugify(input.slug) || input.slug.trim(),
    name: input.name.trim(),
    category: input.category.trim(),
    description: input.description?.trim() || null,
    location: input.location?.trim() || null,
    image_url: input.image_url?.trim() || null,
    image_alt: input.image_alt?.trim() || null,
    best_time: input.best_time?.trim() || null,
    starting_from: input.starting_from,
    per_person_per_night: input.per_person_per_night,
    transport_from_dhaka: input.transport_from_dhaka,
    highlights: input.highlights,
    featured: input.featured,
  }
}

export async function createDestination(input: DestinationInput) {
  const validationError = validateDestinationInput(input)
  if (validationError) return { error: validationError }

  const { data, error } = await supabase.from('destinations').insert(toRow(input)).select('id')
  if (error) {
    return { error: `Could not save this destination: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return {
      error: 'Could not save this destination: no permission or destination not found.',
    }
  }
  return { error: null }
}

export async function updateDestination(id: string, input: DestinationInput) {
  const validationError = validateDestinationInput(input)
  if (validationError) return { error: validationError }

  const { data, error } = await supabase
    .from('destinations')
    .update(toRow(input))
    .eq('id', id)
    .select('id')
  if (error) {
    return { error: `Could not save this destination: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return {
      error: 'Could not save this destination: no permission or destination not found.',
    }
  }
  return { error: null }
}

export async function deleteDestination(id: string) {
  const { data, error } = await supabase
    .from('destinations')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) {
    return { error: `Could not delete this destination: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return {
      error: 'Could not delete this destination: no permission or destination not found.',
    }
  }
  return { error: null }
}

/**
 * Upload a destination image to the public guide-photos bucket (under the
 * admin's own folder, which existing storage policies already allow).
 */
export async function uploadDestinationImage(userId: string, file: File) {
  const validationError = validateAvatarFile(file)
  if (validationError) return { url: null, error: validationError }

  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${userId}/destination-${Date.now()}.${extension}`
  const { error } = await supabase.storage
    .from('guide-photos')
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (error) {
    const unsupported = /mime|content-type|invalid/i.test(error.message ?? '')
    return {
      url: null,
      error: unsupported
        ? 'This image type isn’t supported. Use JPG, PNG, or WebP.'
        : 'Could not upload this image. Try again.',
    }
  }

  const { data } = supabase.storage.from('guide-photos').getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}

export async function fetchAdminReviews() {
  const [reviewsResult, guidesResult] = await Promise.all([
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    supabase.from('guide_profiles').select('id, display_name'),
  ])

  if (reviewsResult.error) {
    return { data: null, error: 'Could not load reviews. Try again.' }
  }
  if (guidesResult.error) {
    return { data: null, error: 'Could not load guide names. Try again.' }
  }

  const names = guideNameMap((guidesResult.data ?? []) as Array<{ id: string; display_name: string }>)
  const data = ((reviewsResult.data ?? []) as ReviewRow[]).map((review) => ({
    ...review,
    guideName: names.get(review.guide_id) ?? 'Unknown guide',
  }))
  return { data, error: null }
}

export async function setReviewStatus(
  reviewId: string,
  status: 'published' | 'hidden' | 'removed',
) {
  const { error } = await supabase.from('reviews').update({ status }).eq('id', reviewId)
  return { error: error ? 'Could not update this review. Try again.' : null }
}
