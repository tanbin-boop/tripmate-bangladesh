import type { GuideService } from './guideServices'
import {
  guideOptions,
  priceOptions,
  sanitizeCounts,
  type PriceCategory,
  type PricedOption,
  type PriceRecord,
  type PriceTier,
} from './prices'

// Student budget optimizer (Phase 3 core — no UI yet).
// Deterministic bounded search over engine-priced options. The emergency reserve
// is carved out of the total budget first; only plans within the usable budget rank.

export interface StudentPreferences {
  /** Subcategory filter for transport, e.g. 'bus'. Ignored when nothing matches. */
  transportSubcategory?: string
  /** Subcategory filter for accommodation, e.g. 'hostel'. Ignored when nothing matches. */
  staySubcategory?: string
  includeActivities?: boolean
  includeGuide?: boolean
}

export interface StudentOptimizerInput {
  origin: string
  destinationSlug: string
  totalBudgetBdt: number
  travellers: number
  nights: number
  reservePct?: number
  preferences?: StudentPreferences
}

export interface PlanLine {
  recordId: string
  category: PriceCategory
  title: string
  tier: PriceTier
  lineCost: number
  sourceName: string | null
  lastVerifiedAt: string | null
}

export type RankReasonCode = 'cheapest' | 'best-balance' | 'alternative'

export type OptimizerSuggestion =
  | { code: 'invalid-budget' }
  | { code: 'missing-data'; categories: PriceCategory[] }
  | { code: 'reduce-nights'; nights: number }
  | { code: 'cheapest-stay'; title: string }
  | { code: 'drop-activities' }
  | { code: 'raise-budget'; amountBdt: number; reservePctPoints: number }

export interface StudentPlan {
  transport: PlanLine
  stay: PlanLine
  food: PlanLine | null
  local: PlanLine | null
  activities: PlanLine[]
  guide: PlanLine | null
  totalCost: number
  perPerson: number
  reserveBdt: number
  usableBudgetBdt: number
  remainingBdt: number
  score: number
  scoreParts: { affordability: number; time: number; comfort: number; value: number }
  rankReasonCode: RankReasonCode
  gaps: PriceCategory[]
}

export type InfeasibleReason = 'invalid-budget' | 'missing-data' | 'over-budget'

export interface InfeasibleResult {
  feasible: false
  reason: InfeasibleReason
  reserveBdt: number
  usableBudgetBdt: number
  gaps: PriceCategory[]
  minimumSupportedBudgetBdt: number | null
  suggestions: OptimizerSuggestion[]
}

export interface FeasibleResult {
  feasible: true
  plan: StudentPlan
  alternatives: StudentPlan[]
  reserveBdt: number
  usableBudgetBdt: number
  gaps: PriceCategory[]
}

export type StudentOptimizerResult = FeasibleResult | InfeasibleResult

const WEIGHTS = { affordability: 0.4, time: 0.25, comfort: 0.2, value: 0.15 }
const MAX_TRANSPORT_OPTIONS = 6
const MAX_STAY_OPTIONS = 6
const MAX_ACTIVITY_SETS = 8

function toLine(option: PricedOption, lineCostOverride?: number): PlanLine {
  return {
    recordId: option.recordId,
    category: option.category,
    title: option.title,
    tier: option.tier,
    lineCost: lineCostOverride ?? option.lineCost,
    sourceName: option.sourceName,
    lastVerifiedAt: option.lastVerifiedAt,
  }
}

/** Round-trip transport cost + hours for one transport option. */
function roundTrip(option: PricedOption): { cost: number; hours: number | null } {
  if (option.unit === 'per_person_round_trip') {
    return { cost: option.lineCost, hours: option.typicalHours }
  }
  return {
    cost: option.lineCost * 2,
    hours: option.typicalHours != null ? option.typicalHours * 2 : null,
  }
}

function activitySubsets(options: PricedOption[]): PricedOption[][] {
  if (options.length === 0) return [[]]
  if (options.length <= 4) {
    const subsets: PricedOption[][] = []
    for (let mask = 0; mask < 1 << options.length; mask += 1) {
      subsets.push(options.filter((_, i) => (mask & (1 << i)) !== 0))
    }
    return subsets
  }
  const byCost = [...options].sort((a, b) => a.lineCost - b.lineCost)
  const subsets: PricedOption[][] = [[], options, ...byCost.slice(0, 5).map((o) => [o])]
  const seen = new Set<string>()
  return subsets.filter((set) => {
    const key = set.map((o) => o.recordId).sort().join(',')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, MAX_ACTIVITY_SETS)
}

function normalize(value: number, min: number, max: number, invert: boolean): number {
  if (max === min) return 1
  const ratio = (value - min) / (max - min)
  return invert ? 1 - ratio : ratio
}

interface Candidate {
  transport: PricedOption
  transportCost: number
  transportHours: number | null
  stay: PricedOption
  activities: PricedOption[]
  totalCost: number
}

export function optimizeStudentBudget(
  input: StudentOptimizerInput,
  records: PriceRecord[],
  guideServices: GuideService[] = [],
  now: Date = new Date(),
): StudentOptimizerResult {
  const counts = sanitizeCounts(input.travellers, input.nights)
  const reservePct = Math.min(0.5, Math.max(0, Number(input.reservePct ?? 0.1) || 0))
  const total = Math.floor(Number(input.totalBudgetBdt))
  const reserveBdt = Number.isFinite(total) && total > 0 ? Math.round(total * reservePct) : 0
  const usableBudgetBdt = Number.isFinite(total) && total > 0 ? total - reserveBdt : 0

  const { options, gaps } = priceOptions(records, input, now)
  const preferences = input.preferences ?? {}

  if (!Number.isFinite(total) || total <= 0) {
    return {
      feasible: false,
      reason: 'invalid-budget',
      reserveBdt: 0,
      usableBudgetBdt: 0,
      gaps,
      minimumSupportedBudgetBdt: null,
      suggestions: [{ code: 'invalid-budget' }],
    }
  }

  if (gaps.length > 0) {
    return {
      feasible: false,
      reason: 'missing-data',
      reserveBdt,
      usableBudgetBdt,
      gaps,
      minimumSupportedBudgetBdt: null,
      suggestions: [{ code: 'missing-data', categories: [...gaps] }],
    }
  }

  const food = options.food?.[0] ?? null
  const local = options.local_transport?.[0] ?? null
  const guide =
    preferences.includeGuide === true ? (guideOptions(guideServices, counts.travellers, now)[0] ?? null) : null

  let transportOptions = (options.transport ?? []).slice(0, MAX_TRANSPORT_OPTIONS)
  if (preferences.transportSubcategory) {
    const matching = transportOptions.filter((o) => o.subcategory === preferences.transportSubcategory)
    if (matching.length > 0) transportOptions = matching
  }
  let stayOptions = (options.accommodation ?? []).slice(0, MAX_STAY_OPTIONS)
  if (preferences.staySubcategory) {
    const matching = stayOptions.filter((o) => o.subcategory === preferences.staySubcategory)
    if (matching.length > 0) stayOptions = matching
  }

  const activityOptions =
    preferences.includeActivities === false
      ? []
      : [...(options.activities ?? []), ...(options.attractions ?? [])]
  const activitySets = activitySubsets(activityOptions)

  const fixedCost = (food?.lineCost ?? 0) + (local?.lineCost ?? 0) + (guide?.lineCost ?? 0)

  const candidates: Candidate[] = []
  for (const transport of transportOptions) {
    const rt = roundTrip(transport)
    for (const stay of stayOptions) {
      for (const activities of activitySets) {
        const totalCost =
          rt.cost + stay.lineCost + fixedCost + activities.reduce((sum, a) => sum + a.lineCost, 0)
        if (totalCost > usableBudgetBdt) continue
        candidates.push({ transport, transportCost: rt.cost, transportHours: rt.hours, stay, activities, totalCost })
      }
    }
  }

  if (candidates.length === 0) {
    const minTransport = Math.min(...transportOptions.map((o) => roundTrip(o).cost))
    const minStay = Math.min(...stayOptions.map((o) => o.lineCost))
    const minRequired = minTransport + minStay + fixedCost
    const minimumSupportedBudgetBdt =
      reservePct < 1 ? Math.ceil(minRequired / (1 - reservePct)) : null
    const suggestions: OptimizerSuggestion[] = []
    if (counts.nights > 0) {
      suggestions.push({ code: 'reduce-nights', nights: counts.nights - 1 })
    }
    const cheapestStay = [...stayOptions].sort((a, b) => a.lineCost - b.lineCost)[0]
    if (cheapestStay && cheapestStay.recordId !== stayOptions[0]?.recordId) {
      suggestions.push({ code: 'cheapest-stay', title: cheapestStay.title })
    }
    if (activityOptions.length > 0) suggestions.push({ code: 'drop-activities' })
    if (minimumSupportedBudgetBdt != null) {
      suggestions.push({
        code: 'raise-budget',
        amountBdt: minimumSupportedBudgetBdt,
        reservePctPoints: Math.round(reservePct * 100),
      })
    }
    return {
      feasible: false,
      reason: 'over-budget',
      reserveBdt,
      usableBudgetBdt,
      gaps,
      minimumSupportedBudgetBdt,
      suggestions,
    }
  }

  const costs = candidates.map((c) => c.totalCost)
  const hoursList = candidates.map((c) => c.transportHours)
  const knownHours = hoursList.filter((h): h is number => h != null)
  const minCost = Math.min(...costs)
  const maxCost = Math.max(...costs)
  const minHours = knownHours.length ? Math.min(...knownHours) : 0
  const maxHours = knownHours.length ? Math.max(...knownHours) : 0
  const maxActivities = Math.max(0, ...candidates.map((c) => c.activities.length))

  function comfortOf(candidate: Candidate): number {
    const levels = [candidate.transport.comfortLevel, candidate.stay.comfortLevel].filter(
      (v): v is number => v != null,
    )
    if (levels.length === 0) return 0.5
    return levels.reduce((sum, v) => sum + v / 5, 0) / levels.length
  }

  const scored = candidates.map((candidate) => {
    const affordability = normalize(candidate.totalCost, minCost, maxCost, true)
    const time =
      candidate.transportHours == null || knownHours.length === 0
        ? 0.5
        : normalize(candidate.transportHours, minHours, maxHours, true)
    const comfort = comfortOf(candidate)
    const value = maxActivities === 0 ? 0.5 : candidate.activities.length / maxActivities
    const score =
      WEIGHTS.affordability * affordability +
      WEIGHTS.time * time +
      WEIGHTS.comfort * comfort +
      WEIGHTS.value * value
    return { candidate, score, parts: { affordability, time, comfort, value } }
  })

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.candidate.totalCost - b.candidate.totalCost ||
      a.candidate.transport.title.localeCompare(b.candidate.transport.title) ||
      a.candidate.stay.title.localeCompare(b.candidate.stay.title),
  )

  function toPlan(
    entry: (typeof scored)[number],
    rank: number,
  ): StudentPlan {
    const { candidate, score, parts } = entry
    const cheapest = candidate.totalCost === minCost
    const rankReasonCode: RankReasonCode = cheapest
      ? 'cheapest'
      : score === scored[0].score && rank === 0
        ? 'best-balance'
        : 'alternative'
    return {
      transport: toLine(candidate.transport, candidate.transportCost),
      stay: toLine(candidate.stay),
      food: food ? toLine(food) : null,
      local: local ? toLine(local) : null,
      activities: candidate.activities.map((a) => toLine(a)),
      guide: guide ? toLine(guide) : null,
      totalCost: candidate.totalCost,
      perPerson: Math.round(candidate.totalCost / counts.travellers),
      reserveBdt,
      usableBudgetBdt,
      remainingBdt: usableBudgetBdt - candidate.totalCost,
      score,
      scoreParts: parts,
      rankReasonCode,
      gaps,
    }
  }

  const [best, ...rest] = scored
  const alternatives: StudentPlan[] = []
  for (const entry of rest) {
    if (alternatives.length >= 2) break
    const diverse = entry.candidate.transport.recordId !== best.candidate.transport.recordId ||
      entry.candidate.stay.recordId !== best.candidate.stay.recordId
    if (diverse) alternatives.push(toPlan(entry, alternatives.length + 1))
  }

  return {
    feasible: true,
    plan: toPlan(best, 0),
    alternatives,
    reserveBdt,
    usableBudgetBdt,
    gaps,
  }
}
