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

function mapRow(row: DestinationRow): DestinationRecord {
  return {
    id: row.slug,
    dbId: row.id,
    name: row.name,
    category: row.category,
    description: row.description ?? '',
    image: row.image_url ?? '',
    imageAlt: row.image_alt ?? row.name,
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

    return {
      data: (data as DestinationRow[]).map(mapRow),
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
