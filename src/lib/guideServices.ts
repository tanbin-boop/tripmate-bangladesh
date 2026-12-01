import { todayKey } from './calendar'
import { supabase } from './supabase'

export type GuideServicePricingType =
  | 'hourly'
  | 'half_day'
  | 'full_day'
  | 'per_person'
  | 'custom'

export type GuideService = {
  id: string
  guide_id: string
  title: string
  description: string | null
  pricing_type: GuideServicePricingType
  price_bdt: number
  duration_hours: number | null
  min_people: number
  max_people: number
  included: string[]
  excluded: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

export type GuideServicePayload = {
  title: string
  description: string
  pricingType: GuideServicePricingType
  priceBdt: number
  durationHours: number | null
  minPeople: number
  maxPeople: number
  included: string[]
  excluded: string[]
  isActive: boolean
}

export type GuideAvailabilityStatus = 'available' | 'unavailable'

export type GuideAvailability = {
  id: string
  guide_id: string
  date: string
  status: GuideAvailabilityStatus
  note: string | null
  created_at: string
}

export const PRICING_TYPE_OPTIONS: Array<{
  value: GuideServicePricingType
  label: string
}> = [
  { value: 'half_day', label: 'Half day' },
  { value: 'full_day', label: 'Full day' },
  { value: 'hourly', label: 'Hourly' },
  { value: 'per_person', label: 'Per person' },
  { value: 'custom', label: 'Custom quote' },
]

export function pricingTypeLabel(type: GuideServicePricingType) {
  return PRICING_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? 'Custom quote'
}

export function formatBdt(amount: number) {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  return `৳${safe.toLocaleString('en-US')}`
}

export function parseItems(value: string) {
  const seen = new Set<string>()

  for (const raw of value.split(/[\n,]+/)) {
    const item = raw.trim()
    if (item) seen.add(item)
  }

  return [...seen].slice(0, 20)
}

export type GuideServiceValidationInput = {
  title: string
  priceBdt: number
  durationHours: number | null
  minPeople: number
  maxPeople: number
}

export function validateGuideService(input: GuideServiceValidationInput) {
  if (input.title.trim().length < 3) {
    return 'Give this service a clear title.'
  }
  if (!Number.isFinite(input.priceBdt) || input.priceBdt < 0) {
    return 'Enter a price in BDT.'
  }
  if (
    input.durationHours !== null &&
    (!Number.isFinite(input.durationHours) || input.durationHours <= 0)
  ) {
    return 'Duration must be greater than zero.'
  }
  if (!Number.isInteger(input.minPeople) || input.minPeople < 1) {
    return 'Minimum group size must be at least 1.'
  }
  if (!Number.isInteger(input.maxPeople) || input.maxPeople < input.minPeople) {
    return 'Maximum group size must be at least the minimum.'
  }
  return null
}

function toRecord(payload: GuideServicePayload) {
  return {
    title: payload.title.trim(),
    description: payload.description.trim() || null,
    pricing_type: payload.pricingType,
    price_bdt: Math.round(payload.priceBdt),
    duration_hours: payload.durationHours,
    min_people: payload.minPeople,
    max_people: payload.maxPeople,
    included: payload.included,
    excluded: payload.excluded,
    is_active: payload.isActive,
  }
}

export async function fetchGuideServices(guideId: string) {
  const { data, error } = await supabase
    .from('guide_services')
    .select('*')
    .eq('guide_id', guideId)
    .order('created_at', { ascending: false })

  if (error) {
    return { data: [] as GuideService[], error: 'Could not load your services.' }
  }

  return { data: data as GuideService[], error: null }
}

export async function createGuideService(guideId: string, payload: GuideServicePayload) {
  const { data, error } = await supabase
    .from('guide_services')
    .insert({ guide_id: guideId, ...toRecord(payload) })
    .select('*')
    .single()

  if (error || !data) {
    return { data: null, error: 'Could not save this service. Please try again.' }
  }

  return { data: data as GuideService, error: null }
}

export async function updateGuideService(id: string, payload: GuideServicePayload) {
  const { data, error } = await supabase
    .from('guide_services')
    .update(toRecord(payload))
    .eq('id', id)
    .select('*')
    .single()

  if (error || !data) {
    return { data: null, error: 'Could not save this service. Please try again.' }
  }

  return { data: data as GuideService, error: null }
}

export async function setGuideServiceActive(id: string, isActive: boolean) {
  const { data, error } = await supabase
    .from('guide_services')
    .update({ is_active: isActive })
    .eq('id', id)
    .select('*')
    .single()

  if (error || !data) {
    return { data: null, error: 'Could not update this service.' }
  }

  return { data: data as GuideService, error: null }
}

export async function deleteGuideService(id: string) {
  const { error } = await supabase.from('guide_services').delete().eq('id', id)

  if (error) {
    return { error: 'Could not delete this service.' }
  }

  return { error: null }
}

export async function fetchPublicGuideServices(guideId: string) {
  const { data, error } = await supabase
    .from('guide_services')
    .select('*')
    .eq('guide_id', guideId)
    .eq('is_active', true)
    .order('price_bdt', { ascending: true })

  if (error) {
    return { data: [] as GuideService[], error: 'Could not load guide services.' }
  }

  return { data: data as GuideService[], error: null }
}

export async function fetchGuideAvailability(guideId: string, fromDate: string, toDate: string) {
  const { data, error } = await supabase
    .from('guide_availability')
    .select('*')
    .eq('guide_id', guideId)
    .gte('date', fromDate)
    .lte('date', toDate)
    .order('date', { ascending: true })

  if (error) {
    return { data: [] as GuideAvailability[], error: 'Could not load availability.' }
  }

  return { data: data as GuideAvailability[], error: null }
}

export async function fetchNextAvailableDate(guideId: string) {
  const { data, error } = await supabase
    .from('guide_availability')
    .select('date')
    .eq('guide_id', guideId)
    .eq('status', 'available')
    .gte('date', todayKey())
    .order('date', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (error) {
    return { date: null, error: 'Could not load availability.' }
  }

  return { date: (data as { date: string } | null)?.date ?? null, error: null }
}

export async function saveGuideAvailability(
  guideId: string,
  date: string,
  status: GuideAvailabilityStatus,
  note: string,
) {
  const { data, error } = await supabase
    .from('guide_availability')
    .upsert(
      {
        guide_id: guideId,
        date,
        status,
        note: note.trim() || null,
      },
      { onConflict: 'guide_id,date' },
    )
    .select('*')
    .single()

  if (error || !data) {
    return { data: null, error: 'Could not save this date. Please try again.' }
  }

  return { data: data as GuideAvailability, error: null }
}

export async function clearGuideAvailability(guideId: string, date: string) {
  const { error } = await supabase
    .from('guide_availability')
    .delete()
    .eq('guide_id', guideId)
    .eq('date', date)

  if (error) {
    return { error: 'Could not clear this date.' }
  }

  return { error: null }
}
