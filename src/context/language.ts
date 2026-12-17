import { createContext, useContext } from 'react'
import { bn } from '../lib/locales/bn'
import { en } from '../lib/locales/en'
import type { TranslationKey } from '../lib/locales/en'

export type Lang = 'en' | 'bn'

export function parseLang(value: string | null | undefined): Lang {
  return value === 'bn' ? 'bn' : 'en'
}

export function nextLang(lang: Lang): Lang {
  return lang === 'en' ? 'bn' : 'en'
}

export function resolve(key: TranslationKey, lang: Lang): string {
  if (lang === 'bn') return bn[key] ?? en[key]
  return en[key]
}

const STATUS_KEYS: Record<string, TranslationKey> = {
  draft: 'status.draft',
  planned: 'status.planned',
  completed: 'status.completed',
  cancelled: 'status.cancelled',
}

export function statusText(status: string, lang: Lang): string {
  const key = STATUS_KEYS[status]
  return key ? resolve(key, lang) : status
}

const BOOKING_STATUS_KEYS: Record<string, TranslationKey> = {
  pending: 'bk.pending',
  accepted: 'bk.accepted',
  confirmed: 'bk.stConfirmed',
  rejected: 'bk.stRejected',
  completed: 'status.completed',
  cancelled: 'status.cancelled',
}

export function bookingStatusText(status: string, lang: Lang): string {
  const key = BOOKING_STATUS_KEYS[status]
  return key ? resolve(key, lang) : status
}

const ROLE_KEYS: Record<string, TranslationKey> = {
  traveler: 'role.traveller',
  traveller: 'role.traveller',
  guide: 'role.guide',
  admin: 'role.admin',
}

export function roleText(role: string, lang: Lang): string {
  const key = ROLE_KEYS[role]
  return key ? resolve(key, lang) : role
}

const PRICING_KEYS: Record<string, TranslationKey> = {
  half_day: 'price.halfDay',
  full_day: 'price.fullDay',
  hourly: 'price.hourly',
  per_person: 'price.perPerson',
  custom: 'price.custom',
}

export function pricingText(type: string, lang: Lang): string {
  const key = PRICING_KEYS[type]
  return key ? resolve(key, lang) : resolve('price.custom', lang)
}

const REPORT_REASON_KEYS: Record<string, TranslationKey> = {
  unsafe_behavior: 'report.unsafe',
  misleading_listing: 'report.misleading',
  harassment: 'report.harassment',
  overcharging: 'report.overcharging',
  no_show: 'report.noShow',
  other: 'report.other',
}

export function reportReasonText(code: string, lang: Lang): string {
  const key = REPORT_REASON_KEYS[code]
  return key ? resolve(key, lang) : resolve('report.other', lang)
}

const TRAVEL_STYLE_KEYS: Record<string, TranslationKey> = {
  budget: 'style.budget',
  comfort: 'style.comfort',
  premium: 'style.premium',
}

export function travelStyleText(style: string, lang: Lang): string {
  const key = TRAVEL_STYLE_KEYS[style]
  return key ? resolve(key, lang) : style
}

const BUDGET_CATEGORY_KEYS: Record<string, TranslationKey> = {
  transport: 'cat.transport',
  stay: 'cat.stay',
  food: 'cat.food',
  local: 'cat.local',
  activities: 'cat.activities',
  reserve: 'cat.reserve',
}

export function budgetCategoryText(id: string, lang: Lang): string {
  const key = BUDGET_CATEGORY_KEYS[id]
  return key ? resolve(key, lang) : id
}

// Saved budget_items use DB categories + stored English labels. Localize the
// well-known planner categories; keep personalized labels (e.g. "Guide: …").
const BUDGET_ITEM_KEYS: Record<string, TranslationKey> = {
  transport: 'cat.transport',
  accommodation: 'cat.stay',
  food: 'cat.food',
}

export function budgetItemText(category: string, label: string | null, lang: Lang): string {
  if (category === 'activities') return resolve('cat.localActivities', lang)
  const key = BUDGET_ITEM_KEYS[category]
  return key ? resolve(key, lang) : (label ?? category)
}

export type LanguageContextValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: TranslationKey) => string
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used inside a LanguageProvider')
  }
  return context
}
