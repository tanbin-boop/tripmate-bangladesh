export const ASSISTANT_MAX_ITEMS = 18
const MAX_EXISTING_ITEMS = 20

export type AssistantTripInput = {
  destination: string
  startDate: string | null
  endDate: string | null
  travellers: number
  budget: number | null
  existing: string[]
  dayCount: number
  lang: 'en' | 'bn'
}

export type AssistantPlanItem = {
  dayNumber: number
  title: string
  startTime: string | null
  location: string | null
  notes: string | null
  cost: number | null
}

export type AssistantMessage = {
  role: 'system' | 'user'
  content: string
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, maxLength)
}

function cleanDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return Number.isFinite(Date.parse(`${value}T00:00:00Z`)) ? value : null
}

export function tripDayCount(startDate?: string | null, endDate?: string | null): number {
  if (!startDate || !endDate) return 1
  const start = Date.parse(`${startDate}T00:00:00Z`)
  const end = Date.parse(`${endDate}T00:00:00Z`)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 1
  const days = Math.floor((end - start) / 86_400_000) + 1
  return Math.min(Math.max(days, 1), 14)
}

export function validateAssistantRequest(raw: unknown): AssistantTripInput | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>

  const destination = cleanText(record.destination, 120)
  if (!destination) return null

  const startDate = cleanDate(record.startDate)
  const endDate = cleanDate(record.endDate)

  const travellersRaw = Number(record.travellers)
  const travellers = Number.isFinite(travellersRaw)
    ? Math.min(20, Math.max(1, Math.trunc(travellersRaw)))
    : 1

  const budgetRaw = typeof record.budget === 'number' ? record.budget : Number(record.budget)
  const budget =
    record.budget !== null &&
    record.budget !== undefined &&
    record.budget !== '' &&
    Number.isFinite(budgetRaw) &&
    budgetRaw >= 0
      ? Math.round(budgetRaw)
      : null

  const existing = Array.isArray(record.existing)
    ? record.existing
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, MAX_EXISTING_ITEMS)
        .map((item) => item.slice(0, 80))
    : []

  return {
    destination,
    startDate,
    endDate,
    travellers,
    budget,
    existing,
    dayCount: tripDayCount(startDate, endDate),
    lang: record.lang === 'bn' ? 'bn' : 'en',
  }
}

export function buildAssistantMessages(input: AssistantTripInput): AssistantMessage[] {
  const maxItems = Math.min(ASSISTANT_MAX_ITEMS, input.dayCount * 3)

  const system = [
    "You are TripMate's trip-planning assistant for Bangladesh.",
    'Return ONLY a JSON object: {"items":[{"day": integer, "title": string, "startTime": "HH:MM" or null, "location": string, "cost": number in BDT or null, "notes": string}]}.',
    `Plan at most 3 activities per day and never more than ${maxItems} items total.`,
    `Use day numbers 1 to ${input.dayCount}.`,
    'Keep titles short, use realistic Bangladeshi taka costs, and set cost to null when unsure.',
    'Do not repeat existing activities. Do not mention bookings, payments, or availability guarantees.',
    'Everything is a suggestion the traveller will review and edit.',
  ].join('\n')

  const language =
    input.lang === 'bn'
      ? 'Write titles and notes in Bengali (bn-BD); keep JSON keys and time format unchanged.'
      : 'Write titles and notes in English.'

  const user = [
    language,
    `Return items with keys "day", "title", "startTime", "location", "cost", "notes".`,
    `Trip data: ${JSON.stringify({
      destination: input.destination,
      startDate: input.startDate,
      endDate: input.endDate,
      travellers: input.travellers,
      budgetBdt: input.budget,
      existingActivities: input.existing,
      days: input.dayCount,
    })}`,
  ].join('\n')

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

function cleanStartTime(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/)
  if (!match) return null
  return `${match[1]!.padStart(2, '0')}:${match[2]}`
}

function cleanCost(value: unknown): number | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return null
    return Math.min(Math.round(value), 1_000_000)
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 0) return null
    return Math.min(Math.round(parsed), 1_000_000)
  }
  return null
}

export function parseAssistantPlan(rawText: string, maxDay: number): AssistantPlanItem[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return []
  }

  if (!parsed || typeof parsed !== 'object') return []
  const items = (parsed as { items?: unknown }).items
  if (!Array.isArray(items)) return []

  const dayLimit = Math.min(21, Math.max(1, Math.trunc(Number(maxDay)) || 1))
  const result: AssistantPlanItem[] = []

  for (const entry of items) {
    if (result.length >= ASSISTANT_MAX_ITEMS) break
    if (!entry || typeof entry !== 'object') continue
    const record = entry as Record<string, unknown>

    const title = cleanText(record.title, 120)
    if (!title) continue

    const dayRaw = Number(record.day ?? record.dayNumber)
    const dayNumber = Number.isFinite(dayRaw)
      ? Math.min(dayLimit, Math.max(1, Math.trunc(dayRaw)))
      : 1

    result.push({
      dayNumber,
      title,
      startTime: cleanStartTime(record.startTime),
      location: cleanText(record.location, 80),
      notes: cleanText(record.notes, 300),
      cost: cleanCost(record.cost),
    })
  }

  return result
}

export async function requestAssistantPlan(
  input: Omit<AssistantTripInput, 'dayCount'>,
  accessToken: string,
): Promise<{ items: AssistantPlanItem[]; error: string | null }> {
  try {
    const response = await fetch('/api/assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ ...input, dayCount: tripDayCount(input.startDate, input.endDate) }),
    })

    const payload = (await response.json().catch(() => null)) as
      | { items?: unknown; error?: unknown }
      | null

    if (!response.ok) {
      return {
        items: [],
        error:
          typeof payload?.error === 'string'
            ? payload.error
            : 'The assistant is unavailable right now. Please try again later.',
      }
    }

    const items = Array.isArray(payload?.items)
      ? (payload.items as AssistantPlanItem[]).filter(
          (item) => item && typeof item.title === 'string' && item.title.trim().length > 0,
        )
      : []

    if (items.length === 0) {
      return { items: [], error: 'The assistant could not draft a plan. Please try again.' }
    }

    return { items, error: null }
  } catch {
    return {
      items: [],
      error: 'Could not reach the assistant. Check your connection and try again.',
    }
  }
}
