import type { Destination } from '../data/destinations'

export type TravelStyle = 'budget' | 'comfort' | 'premium'
export type TransportMode = 'bus' | 'train' | 'flight'
export type StayType = 'hostel' | 'guesthouse' | 'hotel' | 'resort'
export type FoodStyle = 'local' | 'mixed' | 'comfort'
export type ActivityLevel = 'light' | 'balanced' | 'full'

export type BudgetInput = {
  destination: Destination
  origin: string
  travellers: number
  nights: number
  transport: TransportMode
  stay: StayType
  food: FoodStyle
  activities: ActivityLevel
}

export type BudgetCategory = {
  id: 'transport' | 'stay' | 'food' | 'local' | 'activities' | 'reserve'
  label: string
  amount: number
}

export type BudgetEstimate = {
  categories: BudgetCategory[]
  total: number
  perPerson: number
  perDay: number
  days: number
}

export type BudgetSuggestion = {
  id: string
  title: string
  detail: string
  bnTitle?: string
  bnDetail?: string
  saving: number
  apply?: Partial<Pick<BudgetInput, 'transport' | 'stay' | 'food' | 'activities' | 'nights'>>
}

type StylePreset = Pick<BudgetInput, 'transport' | 'stay' | 'food' | 'activities'>

export const stylePresets: Record<TravelStyle, StylePreset> = {
  budget: { transport: 'bus', stay: 'hostel', food: 'local', activities: 'light' },
  comfort: { transport: 'train', stay: 'guesthouse', food: 'mixed', activities: 'balanced' },
  premium: { transport: 'flight', stay: 'hotel', food: 'comfort', activities: 'full' },
}

export const travelStyleLabels: Record<TravelStyle, string> = {
  budget: 'Budget',
  comfort: 'Comfort',
  premium: 'Premium',
}

const transportMultipliers: Record<TransportMode, number> = {
  bus: 0.7,
  train: 0.9,
  flight: 2.4,
}

const stayMultipliers: Record<StayType, number> = {
  hostel: 0.6,
  guesthouse: 0.85,
  hotel: 1.15,
  resort: 1.8,
}

const foodMultipliers: Record<FoodStyle, number> = {
  local: 0.7,
  mixed: 1,
  comfort: 1.5,
}

const activityMultipliers: Record<ActivityLevel, number> = {
  light: 0.6,
  balanced: 1,
  full: 1.5,
}

function roundTo50(value: number) {
  return Math.round(value / 50) * 50
}

export function estimateBudget(input: BudgetInput): BudgetEstimate {
  const { destination } = input
  // Domain guard: degenerate counts (0/negative/NaN from typed inputs) must never
  // poison totals with Infinity/NaN. UI steppers already clamp; this is the backstop.
  const travellers = Math.max(1, Math.floor(Number(input.travellers)) || 1)
  const nights = Math.max(0, Math.floor(Number(input.nights)) || 0)
  const days = nights + 1
  const originFactor = input.origin === 'Dhaka' ? 1 : 1.12

  const transport = roundTo50(
    destination.transportFromDhaka *
      transportMultipliers[input.transport] *
      travellers *
      originFactor,
  )
  const stay = roundTo50(
    destination.perPersonPerNight * stayMultipliers[input.stay] * nights * travellers,
  )
  const food = roundTo50(
    destination.perPersonPerNight * 0.35 * foodMultipliers[input.food] * days * travellers,
  )
  const local = roundTo50(destination.startingFrom * 0.12 * travellers)
  const activities = roundTo50(
    destination.startingFrom * 0.18 * activityMultipliers[input.activities] * travellers,
  )

  const subtotal = transport + stay + food + local + activities
  const reserve = roundTo50(subtotal * 0.05)
  const total = transport + stay + food + local + activities + reserve

  return {
    categories: [
      { id: 'transport', label: 'Transport', amount: transport },
      { id: 'stay', label: 'Accommodation', amount: stay },
      { id: 'food', label: 'Food', amount: food },
      { id: 'local', label: 'Local transport', amount: local },
      { id: 'activities', label: 'Activities', amount: activities },
      { id: 'reserve', label: 'Emergency reserve', amount: reserve },
    ],
    total,
    perPerson: Math.round(total / travellers),
    perDay: Math.round(total / days),
    days,
  }
}

export function detectStyle(
  input: Pick<BudgetInput, 'transport' | 'stay' | 'food' | 'activities'>,
): TravelStyle | 'custom' {
  for (const style of Object.keys(stylePresets) as TravelStyle[]) {
    const preset = stylePresets[style]
    if (
      preset.transport === input.transport &&
      preset.stay === input.stay &&
      preset.food === input.food &&
      preset.activities === input.activities
    ) {
      return style
    }
  }
  return 'custom'
}

export function getBudgetSuggestions(input: BudgetInput): BudgetSuggestion[] {
  const currentTotal = estimateBudget(input).total
  const suggestions: BudgetSuggestion[] = []

  function addSuggestion(
    suggestion: Omit<BudgetSuggestion, 'saving'> & { overrides: Partial<BudgetInput> },
  ) {
    const saving = currentTotal - estimateBudget({ ...input, ...suggestion.overrides }).total
    if (saving <= 0) return
    suggestions.push({
      id: suggestion.id,
      title: suggestion.title,
      detail: suggestion.detail,
      bnTitle: suggestion.bnTitle,
      bnDetail: suggestion.bnDetail,
      saving,
      apply: suggestion.apply,
    })
  }

  if (input.transport !== 'bus') {
    addSuggestion({
      id: 'transport-bus',
      title: 'Take the bus instead',
      detail: 'Bus is the cheapest way to reach this destination in the estimate.',
      bnTitle: 'বদলে বাস নিন',
      bnDetail: 'হিসাবে এই গন্তব্যে পৌঁছানোর সবচেয়ে সস্তা উপায় বাস।',
      overrides: { transport: 'bus' },
      apply: { transport: 'bus' },
    })
  }

  if (input.stay !== 'hostel') {
    addSuggestion({
      id: 'stay-hostel',
      title: 'Try a hostel or basic guesthouse',
      detail: 'A simpler stay cuts the biggest line in most Bangladesh trip budgets.',
      bnTitle: 'হোস্টেল বা সাধারণ গেস্টহাউস চেষ্টা করুন',
      bnDetail: 'সহজ থাকা বাংলাদেশের বেশিরভাগ ভ্রমণ বাজেটের সবচেয়ে বড় খরচ কমায়।',
      overrides: { stay: 'hostel' },
      apply: { stay: 'hostel' },
    })
  }

  if (input.food !== 'local') {
    addSuggestion({
      id: 'food-local',
      title: 'Eat where locals eat',
      detail: 'Local rice, fish, and street food cost far less than hotel meals.',
      bnTitle: 'স্থানীয়রা যেখানে খায় সেখানে খান',
      bnDetail: 'স্থানীয় ভাত, মাছ আর স্ট্রিট ফুড হোটেলের খাবারের চেয়ে অনেক সস্তা।',
      overrides: { food: 'local' },
      apply: { food: 'local' },
    })
  }

  if (input.activities !== 'light') {
    addSuggestion({
      id: 'activities-light',
      title: 'Choose fewer paid activities',
      detail: 'Keep one or two highlights and spend the rest of the time walking.',
      bnTitle: 'কম পেইড কার্যকলাপ বেছে নিন',
      bnDetail: 'এক-দুটি হাইলাইট রাখুন, বাকি সময় হাঁটাহাঁটি করুন।',
      overrides: { activities: 'light' },
      apply: { activities: 'light' },
    })
  }

  if (input.nights > 1) {
    addSuggestion({
      id: 'nights-trim',
      title: 'Trim one night',
      detail: 'One less night removes a night of stay, a day of food, and part of the reserve.',
      bnTitle: 'এক রাত কমান',
      bnDetail: 'এক রাত কমালে এক রাতের থাকা, একদিনের খাওয়া আর অংশবিশেষ রিজার্ভ সরে যায়।',
      overrides: { nights: input.nights - 1 },
      apply: { nights: input.nights - 1 },
    })
  }

  return suggestions.sort((a, b) => b.saving - a.saving).slice(0, 4)
}
