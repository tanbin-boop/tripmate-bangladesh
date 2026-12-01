import { supabase } from './supabase'

export type PublicGuide = {
  id: string
  display_name: string
  bio: string | null
  base_location: string | null
  languages: string[]
  specialties: string[]
  years_experience: number
  profile_photo_url: string | null
  cover_photo_url: string | null
  service_areas: string[]
  starting_price_bdt: number | null
}

export type PublicGuideFilters = {
  query: string
  destination: string
  language: string
}

type PublicGuideRow = Omit<PublicGuide, 'service_areas'>

const guideColumns =
  'id,display_name,bio,base_location,languages,specialties,years_experience,profile_photo_url,cover_photo_url,starting_price_bdt'

async function attachServiceAreas(rows: PublicGuideRow[]): Promise<PublicGuide[]> {
  if (rows.length === 0) return []

  const { data } = await supabase
    .from('guide_service_areas')
    .select('guide_id,destination_slug')
    .in('guide_id', rows.map((row) => row.id))

  const areasByGuide = new Map<string, string[]>()

  for (const area of (data ?? []) as Array<{ guide_id: string; destination_slug: string }>) {
    const current = areasByGuide.get(area.guide_id) ?? []
    current.push(area.destination_slug)
    areasByGuide.set(area.guide_id, current)
  }

  return rows.map((row) => ({
    ...row,
    service_areas: areasByGuide.get(row.id) ?? [],
  }))
}

export async function fetchPublicGuides() {
  const { data, error } = await supabase
    .from('guide_directory')
    .select(guideColumns)
    .eq('verification_status', 'approved')
    .eq('is_active', true)
    .eq('is_hidden', false)
    .order('display_name', { ascending: true })

  if (error) {
    return { data: [] as PublicGuide[], error: 'Could not load guides right now.' }
  }

  return { data: await attachServiceAreas(data as PublicGuideRow[]), error: null }
}

export async function fetchPublicGuide(guideId: string) {
  const { data, error } = await supabase
    .from('guide_directory')
    .select(guideColumns)
    .eq('id', guideId)
    .eq('verification_status', 'approved')
    .eq('is_active', true)
    .eq('is_hidden', false)
    .maybeSingle()

  if (error) {
    return { data: null, error: 'Could not load this guide.' }
  }

  if (!data) {
    return { data: null, error: null }
  }

  const [guide] = await attachServiceAreas([data as PublicGuideRow])
  return { data: guide, error: null }
}

export function filterPublicGuides(guides: PublicGuide[], filters: PublicGuideFilters) {
  const search = filters.query.trim().toLowerCase()

  return guides.filter((guide) => {
    if (filters.destination && !guide.service_areas.includes(filters.destination)) {
      return false
    }

    if (
      filters.language &&
      !guide.languages.some((language) => language.toLowerCase() === filters.language.toLowerCase())
    ) {
      return false
    }

    if (!search) return true

    const haystack = [
      guide.display_name,
      guide.base_location,
      guide.bio,
      guide.languages.join(' '),
      guide.specialties.join(' '),
      guide.service_areas.join(' '),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return haystack.includes(search)
  })
}

export function collectLanguages(guides: PublicGuide[]) {
  const languages = new Set<string>()

  for (const guide of guides) {
    for (const language of guide.languages) {
      if (language.trim()) languages.add(language.trim())
    }
  }

  return [...languages].sort((a, b) => a.localeCompare(b))
}
