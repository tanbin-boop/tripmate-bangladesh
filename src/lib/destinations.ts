import { destinations as staticDestinations } from '../data/destinations'
import type { Destination } from '../data/destinations'
import { supabase } from './supabase'

export type DestinationRecord = Destination & {
  dbId: string
}

type DestinationRow = {
  id: string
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
  highlights: string[] | null
  featured: boolean
}

const destinationImageUpdates: Record<string, { image: string; imageAlt: string }> = {
  'coxs-bazar': {
    image: '/images/coxs-bazar-2026.webp',
    imageAlt: "A quiet rocky shoreline with waves rolling in near Cox's Bazar",
  },
  sylhet: {
    image: '/images/sylhet-2026.webp',
    imageAlt: 'Clear water, smooth stones, and green hills at Bichnakandi in Sylhet',
  },
  'sajek-valley': {
    image: '/images/sajek-valley-2026.webp',
    imageAlt: 'Thatched hillside huts overlooking a sea of clouds in Sajek Valley',
  },
  kuakata: {
    image: '/images/kuakata-2026.webp',
    imageAlt: 'A traveller watching the sunset from a rocky beach at Kuakata',
  },
  sundarbans: {
    image: '/images/sundarbans-2026.webp',
    imageAlt: 'Traditional wooden boats resting in a quiet mangrove creek in the Sundarbans',
  },
}

export function mapRow(row: DestinationRow): DestinationRecord {
  const imageUpdate = destinationImageUpdates[row.slug]
  // Database image wins (admin uploads); built-in refreshes are only a fallback
  // for rows that have no image_url of their own.
  const hasDatabaseImage = Boolean(row.image_url?.trim())

  return {
    id: row.slug,
    dbId: row.id,
    name: row.name,
    category: row.category,
    description: row.description ?? '',
    image: hasDatabaseImage ? (row.image_url as string) : (imageUpdate?.image ?? ''),
    imageAlt: hasDatabaseImage
      ? (row.image_alt ?? row.name)
      : (imageUpdate?.imageAlt ?? row.image_alt ?? row.name),
    location: row.location ?? '',
    bestTime: row.best_time ?? '',
    startingFrom: row.starting_from ?? 0,
    perPersonPerNight: row.per_person_per_night ?? 0,
    transportFromDhaka: row.transport_from_dhaka ?? 0,
    highlights: row.highlights ?? [],
    featured: row.featured,
  }
}

const fallbackRecords: DestinationRecord[] = staticDestinations.map((destination) => ({
  ...destination,
  dbId: '',
}))

export async function fetchDestinations(): Promise<{
  data: DestinationRecord[]
  error: string | null
  usingFallback: boolean
}> {
  try {
    const { data, error } = await supabase
      .from('destinations')
      .select('*')
      .order('featured', { ascending: false })
      .order('name', { ascending: true })

    if (error) {
      return { data: fallbackRecords, error: null, usingFallback: true }
    }

    const mapped = (data as DestinationRow[]).map(mapRow)
    const known = new Set(mapped.map((destination) => destination.id))

    for (const fallback of fallbackRecords) {
      if (!known.has(fallback.id)) mapped.push(fallback)
    }

    mapped.sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name),
    )

    return {
      data: mapped,
      error: null,
      usingFallback: false,
    }
  } catch {
    return { data: fallbackRecords, error: null, usingFallback: true }
  }
}

export async function fetchDestinationBySlug(slug: string): Promise<{
  data: DestinationRecord | null
  error: string | null
}> {
  const { data, error } = await supabase
    .from('destinations')
    .select('*')
    .eq('slug', slug)
    .maybeSingle()

  if (error) {
    return { data: null, error: 'Could not load this destination.' }
  }

  return { data: data ? mapRow(data as DestinationRow) : null, error: null }
}
