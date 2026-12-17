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
  if (record.sourceType === 'fixture' || record.verificationStatus === 'sample') return 'sample'
  if (record.sourceType === 'historical') return 'estimated'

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
      }
      const tier = tierOf(record, now) ?? 'estimated'
      return toOption(record, tier, travellers, 0)
    })
    .sort(compareOptions)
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
