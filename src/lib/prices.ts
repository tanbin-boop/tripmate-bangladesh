import type { GuideService } from './guideServices'
import { supabase } from './supabase'

// Deterministic price engine over `price_records` (see STUDENT_BUDGET_ARCHITECTURE.md).
// No AI, no invented defaults at plan time: every option carries a trust tier, and
// missing categories are reported as gaps instead of being filled with guesses.

export type PriceCategory =
  | 'transport'
  | 'accommodation'
  | 'food'
  | 'local_transport'
  | 'attractions'
  | 'activities'
  | 'guide_service'
  | 'other'

export type PriceUnit =
  | 'per_person'
  | 'per_person_round_trip'
  | 'per_room_night'
  | 'per_person_night'
  | 'per_person_day'
  | 'per_trip'
  | 'per_group'

export type PriceSourceType =
  | 'fixture'
  | 'admin_verified'
  | 'official'
  | 'provider_quote'
  | 'community'
  | 'historical'

export type PriceVerification = 'sample' | 'pending' | 'verified' | 'rejected' | 'outdated'

export type PriceTier = 'verified' | 'stale' | 'estimated' | 'sample'

export interface PriceRecord {
  id: string
  category: PriceCategory
  subcategory: string | null
  origin: string | null
  destinationSlug: string | null
  providerName: string | null
  title: string
  amountBdt: number
  unit: PriceUnit
  peopleCovered: number
  typicalHours: number | null
  comfortLevel: number | null
  sourceType: PriceSourceType
  sourceName: string | null
  sourceRef: string | null
  verificationStatus: PriceVerification
  submittedBy: string | null
  verifiedBy: string | null
  lastVerifiedAt: string | null
  expiresAt: string | null
  isActive: boolean
  createdAt: string | null
}

type PriceRecordRow = {
  id: string
  category: string
  subcategory: string | null
  origin: string | null
  destination_slug: string | null
  provider_name: string | null
  title: string
  amount_bdt: number
  unit: string
  people_covered: number
  typical_hours: number | null
  comfort_level: number | null
  source_type: string
  source_name: string | null
  source_ref: string | null
  verification_status: string
  submitted_by: string | null
  verified_by: string | null
  last_verified_at: string | null
  expires_at: string | null
  is_active: boolean
  created_at?: string | null
}

export function toPriceRecord(row: PriceRecordRow): PriceRecord {
  return {
    id: row.id,
    category: row.category as PriceCategory,
    subcategory: row.subcategory,
    origin: row.origin,
    destinationSlug: row.destination_slug,
    providerName: row.provider_name,
    title: row.title,
    amountBdt: row.amount_bdt,
    unit: row.unit as PriceUnit,
    peopleCovered: row.people_covered,
    typicalHours: row.typical_hours,
    comfortLevel: row.comfort_level,
    sourceType: row.source_type as PriceSourceType,
    sourceName: row.source_name,
    sourceRef: row.source_ref,
    verificationStatus: row.verification_status as PriceVerification,
    submittedBy: row.submitted_by,
    verifiedBy: row.verified_by,
    lastVerifiedAt: row.last_verified_at,
    expiresAt: row.expires_at,
    isActive: row.is_active,
    createdAt: row.created_at ?? null,
  }
}

export function sanitizeCounts(travellers: number, nights: number) {
  const safeTravellers = Math.max(1, Math.floor(Number(travellers)) || 1)
  const safeNights = Math.max(0, Math.floor(Number(nights)) || 0)
  return { travellers: safeTravellers, nights: safeNights, days: safeNights + 1 }
}

const TIER_RANK: Record<PriceTier, number> = { verified: 0, stale: 1, estimated: 2, sample: 3 }

export function tierRank(tier: PriceTier): number {
  return TIER_RANK[tier]
}

function daysBetween(earlierIso: string, now: Date): number {
  const earlier = new Date(earlierIso).getTime()
  if (!Number.isFinite(earlier)) return Number.POSITIVE_INFINITY
  return Math.floor((now.getTime() - earlier) / 86_400_000)
}

/** Trust tier for a record, or null when the record must never be used (inactive/pending/rejected). */
export function tierOf(
  record: Pick<
    PriceRecord,
    'category' | 'sourceType' | 'verificationStatus' | 'lastVerifiedAt' | 'expiresAt' | 'isActive'
  >,
  now: Date = new Date(),
): PriceTier | null {
  if (!record.isActive) return null
  if (record.verificationStatus === 'pending' || record.verificationStatus === 'rejected') return null
  if (record.verificationStatus === 'sample') return 'sample'
  if (record.sourceType === 'historical') return 'estimated'
  if (
    record.sourceType === 'fixture' &&
    record.verificationStatus !== 'verified' &&
    record.verificationStatus !== 'outdated'
  ) {
    return 'sample'
  }

  // An admin-verified row earns the verified family even if it began as a fixture:
  // clicking Verify in the admin UI must actually promote the price.
  if (record.verificationStatus === 'verified' || record.verificationStatus === 'outdated') {
    if (record.expiresAt && new Date(`${record.expiresAt}T00:00:00`).getTime() < now.getTime()) {
      return 'estimated'
    }
    if (record.verificationStatus === 'outdated') return 'stale'
    const windowDays = record.category === 'transport' ? 180 : 365
    if (!record.lastVerifiedAt) return 'stale'
    return daysBetween(record.lastVerifiedAt, now) > windowDays ? 'stale' : 'verified'
  }

  return 'estimated'
}

export function lineCost(
  priced: { unit: PriceUnit; amountBdt: number; peopleCovered: number },
  travellers: number,
  nights: number,
): number {
  const counts = sanitizeCounts(travellers, nights)
  const covered = Math.max(1, Math.floor(Number(priced.peopleCovered)) || 1)
  const amount = Number.isFinite(priced.amountBdt) ? priced.amountBdt : 0

  switch (priced.unit) {
    case 'per_person':
    case 'per_person_round_trip':
      return amount * counts.travellers
    case 'per_room_night':
      return amount * Math.ceil(counts.travellers / covered) * counts.nights
    case 'per_person_night':
      return amount * counts.travellers * counts.nights
    case 'per_person_day':
      return amount * counts.travellers * counts.days
    case 'per_trip':
      return amount
    case 'per_group':
      return amount * Math.ceil(counts.travellers / covered)
  }
}

export interface PricedOption {
  recordId: string
  category: PriceCategory
  subcategory: string | null
  title: string
  providerName: string | null
  amountBdt: number
  unit: PriceUnit
  peopleCovered: number
  tier: PriceTier
  sourceName: string | null
  sourceRef: string | null
  lastVerifiedAt: string | null
  expiresAt: string | null
  typicalHours: number | null
  comfortLevel: number | null
  lineCost: number
  perPerson: number
}

function toOption(record: PriceRecord, tier: PriceTier, travellers: number, nights: number): PricedOption {
  const cost = lineCost(record, travellers, nights)
  const counts = sanitizeCounts(travellers, nights)
  return {
    recordId: record.id,
    category: record.category,
    subcategory: record.subcategory,
    title: record.title,
    providerName: record.providerName,
    amountBdt: record.amountBdt,
    unit: record.unit,
    peopleCovered: record.peopleCovered,
    tier,
    sourceName: record.sourceName,
    sourceRef: record.sourceRef,
    lastVerifiedAt: record.lastVerifiedAt,
    expiresAt: record.expiresAt,
    typicalHours: record.typicalHours,
    comfortLevel: record.comfortLevel,
    lineCost: cost,
    perPerson: Math.round(cost / counts.travellers),
  }
}

function compareOptions(a: PricedOption, b: PricedOption): number {
  return (
    tierRank(a.tier) - tierRank(b.tier) ||
    a.lineCost - b.lineCost ||
    a.title.localeCompare(b.title) ||
    a.recordId.localeCompare(b.recordId)
  )
}

export const REQUIRED_CATEGORIES: PriceCategory[] = [
  'transport',
  'accommodation',
  'food',
  'local_transport',
]

export interface PriceQuery {
  origin: string
  destinationSlug: string
  travellers: number
  nights: number
}

export function priceOptions(
  records: PriceRecord[],
  query: PriceQuery,
  now: Date = new Date(),
): { options: Partial<Record<PriceCategory, PricedOption[]>>; gaps: PriceCategory[] } {
  const grouped = new Map<PriceCategory, PricedOption[]>()

  for (const record of records) {
    if (record.destinationSlug !== query.destinationSlug) continue
    // Transport is route-specific; other categories are destination-local.
    if (record.category === 'transport' && record.origin !== null && record.origin !== query.origin) {
      continue
    }
    const tier = tierOf(record, now)
    if (!tier) continue
    const option = toOption(record, tier, query.travellers, query.nights)
    grouped.set(record.category, [...(grouped.get(record.category) ?? []), option])
  }

  const options: Partial<Record<PriceCategory, PricedOption[]>> = {}
  for (const [category, list] of grouped) options[category] = list.sort(compareOptions)

  const gaps = REQUIRED_CATEGORIES.filter((category) => !options[category]?.length)
  return { options, gaps }
}

/** Guide prices come from the existing guide_services table — real, guide-entered prices. */
export function guideOptions(
  services: GuideService[],
  travellers: number,
  now: Date = new Date(),
): PricedOption[] {
  return services
    .filter((service) => service.is_active)
    .map((service) => {
      const unit: PriceUnit = service.pricing_type === 'per_person' ? 'per_person' : 'per_trip'
      const amountBdt =
        service.pricing_type === 'hourly'
          ? service.price_bdt * (service.duration_hours ?? 1)
          : service.price_bdt
      const record: PriceRecord = {
        id: service.id,
        category: 'guide_service',
        subcategory: service.pricing_type,
        origin: null,
        destinationSlug: null,
        providerName: null,
        title: service.title,
        amountBdt,
        unit,
        peopleCovered: 1,
        typicalHours: service.duration_hours,
        comfortLevel: null,
        sourceType: 'admin_verified',
        sourceName: 'Guide service listing',
        sourceRef: null,
        verificationStatus: 'verified',
        submittedBy: null,
        verifiedBy: null,
        lastVerifiedAt: service.updated_at,
        expiresAt: null,
        isActive: true,
        createdAt: service.created_at,
      }
      const tier = tierOf(record, now) ?? 'estimated'
      return toOption(record, tier, travellers, 0)
    })
    .sort(compareOptions)
}

// ---------------------------------------------------------------------------
// Admin price management (portal only; RLS restricts writes to admins)
// ---------------------------------------------------------------------------

export interface PriceFormInput {
  category: string
  subcategory: string
  origin: string
  destinationSlug: string
  providerName: string
  title: string
  amountBdt: string
  unit: string
  peopleCovered: string
  typicalHours: string
  comfortLevel: string
  sourceType: string
  sourceName: string
  sourceRef: string
  expiresAt: string
}

export function validatePriceInput(input: PriceFormInput): string | null {
  if (!input.title.trim()) return 'Give the price a title.'
  const amount = Number(input.amountBdt)
  if (!Number.isInteger(amount) || amount < 0) {
    return 'Amount must be a whole number of taka, 0 or more.'
  }
  const covered = Number(input.peopleCovered || 1)
  if (!Number.isInteger(covered) || covered < 1) return 'People covered must be at least 1.'
  if (input.typicalHours.trim() !== '') {
    const hours = Number(input.typicalHours)
    if (!Number.isFinite(hours) || hours < 0) return 'Typical hours must be 0 or more.'
  }
  if (input.comfortLevel.trim() !== '') {
    const comfort = Number(input.comfortLevel)
    if (!Number.isInteger(comfort) || comfort < 1 || comfort > 5) {
      return 'Comfort must be between 1 and 5.'
    }
  }
  return null
}

export function pricePayload(input: PriceFormInput) {
  const nullableNumber = (value: string) => (value.trim() === '' ? null : Number(value))
  return {
    category: input.category,
    subcategory: input.subcategory.trim() || null,
    origin: input.origin.trim() || null,
    destination_slug: input.destinationSlug || null,
    provider_name: input.providerName.trim() || null,
    title: input.title.trim(),
    amount_bdt: Math.round(Number(input.amountBdt)),
    unit: input.unit,
    people_covered: Math.max(1, Math.round(Number(input.peopleCovered || 1))),
    typical_hours: nullableNumber(input.typicalHours),
    comfort_level: nullableNumber(input.comfortLevel),
    source_type: input.sourceType,
    source_name: input.sourceName.trim() || null,
    source_ref: input.sourceRef.trim() || null,
    expires_at: input.expiresAt || null,
  }
}

export type PriceVerificationAction = 'verify' | 'outdate' | 'reject'

export function verificationPatch(
  action: PriceVerificationAction,
  userId: string,
  now: Date = new Date(),
) {
  if (action === 'verify') {
    return {
      verification_status: 'verified',
      verified_by: userId,
      last_verified_at: now.toISOString(),
    }
  }
  if (action === 'outdate') return { verification_status: 'outdated' }
  return { verification_status: 'rejected' }
}

export interface AdminPriceFilters {
  destinationSlug?: string
  category?: string
  verificationStatus?: string
}

export async function fetchAdminPrices(filters: AdminPriceFilters = {}) {
  let query = supabase
    .from('price_records')
    .select('*')
    .order('destination_slug', { ascending: true })
    .order('category', { ascending: true })
    .order('amount_bdt', { ascending: true })

  if (filters.destinationSlug) query = query.eq('destination_slug', filters.destinationSlug)
  if (filters.category) query = query.eq('category', filters.category)
  if (filters.verificationStatus) query = query.eq('verification_status', filters.verificationStatus)

  const { data, error } = await query
  if (error) return { data: [] as PriceRecord[], error: 'Could not load prices.' }
  return { data: (data as PriceRecordRow[]).map(toPriceRecord), error: null }
}

export async function createPriceRecord(input: PriceFormInput, userId: string) {
  const validationError = validatePriceInput(input)
  if (validationError) return { error: validationError }

  const isFixture = input.sourceType === 'fixture'
  const { error } = await supabase.from('price_records').insert({
    ...pricePayload(input),
    verification_status: isFixture ? 'sample' : 'verified',
    verified_by: isFixture ? null : userId,
    last_verified_at: isFixture ? null : new Date().toISOString(),
  })
  return { error: error ? 'Could not add this price.' : null }
}

export async function updatePriceRecord(id: string, input: PriceFormInput) {
  const validationError = validatePriceInput(input)
  if (validationError) return { error: validationError }
  const { error } = await supabase
    .from('price_records')
    .update(pricePayload(input))
    .eq('id', id)
  return { error: error ? 'Could not save this price.' : null }
}

export async function setPriceVerification(
  id: string,
  action: PriceVerificationAction,
  userId: string,
) {
  const { error } = await supabase
    .from('price_records')
    .update(verificationPatch(action, userId))
    .eq('id', id)
  return { error: error ? 'Could not update verification.' : null }
}

export async function setPriceActive(id: string, active: boolean) {
  const { error } = await supabase
    .from('price_records')
    .update({ is_active: active })
    .eq('id', id)
  return { error: error ? 'Could not update this price.' : null }
}

/**
 * Homepage draft lines (transport / stay / local) from the engine, falling back
 * to the legacy base-fare math per line when no record exists. Total is the exact
 * sum, matching what createTrip persists as budget lines.
 */
export function tripSearchLines(
  records: PriceRecord[],
  query: PriceQuery,
  fallback: { transportFromDhaka: number; perPersonPerNight: number },
  now: Date = new Date(),
): { transport: number; stay: number; local: number; total: number } {
  const counts = sanitizeCounts(query.travellers, query.nights)
  const originFactor = query.origin === 'Dhaka' ? 1 : 1.12

  const fallbackTransport = Math.round(
    fallback.transportFromDhaka * counts.travellers * originFactor,
  )
  const fallbackStay = fallback.perPersonPerNight * counts.nights * counts.travellers

  const { options } = priceOptions(records, query, now)
  const transport = options.transport?.[0]?.lineCost ?? fallbackTransport
  const stay = options.accommodation?.[0]?.lineCost ?? fallbackStay
  const local = options.local_transport?.[0]?.lineCost ?? Math.round(stay * 0.18)

  return { transport, stay, local, total: transport + stay + local }
}

/**
 * Payload for a community submission. The database RLS enforces the same rules;
 * forcing the fields here too keeps the intent explicit and testable.
 */
export function submissionPayload(input: PriceFormInput, userId: string) {
  return {
    ...pricePayload(input),
    source_type: 'community',
    verification_status: 'pending',
    submitted_by: userId,
    verified_by: null,
    last_verified_at: null,
  }
}

export async function submitPriceRecord(input: PriceFormInput, userId: string) {
  const validationError = validatePriceInput(input)
  if (validationError) return { error: validationError }
  const { error } = await supabase.from('price_records').insert(submissionPayload(input, userId))
  return { error: error ? 'Could not submit this price. Please try again.' : null }
}

export async function fetchMyPriceSubmissions(userId: string) {
  const { data, error } = await supabase
    .from('price_records')
    .select('*')
    .eq('submitted_by', userId)
    .order('created_at', { ascending: false })

  if (error) return { data: [] as PriceRecord[], error: 'Could not load your submissions.' }
  return { data: (data as PriceRecordRow[]).map(toPriceRecord), error: null }
}

export async function fetchRoutePrices(destinationSlug: string) {
  const { data, error } = await supabase
    .from('price_records')
    .select('*')
    .eq('destination_slug', destinationSlug)
    .eq('is_active', true)

  if (error) return { data: [] as PriceRecord[], error: 'Could not load prices.' }
  return { data: (data as PriceRecordRow[]).map(toPriceRecord), error: null }
}
