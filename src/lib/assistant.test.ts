import { describe, expect, it } from 'vitest'
import {
  ASSISTANT_MAX_ITEMS,
  buildAssistantMessages,
  parseAssistantPlan,
  tripDayCount,
  validateAssistantRequest,
} from './assistant'

describe('parseAssistantPlan', () => {
  it('parses and normalises valid items', () => {
    const items = parseAssistantPlan(
      JSON.stringify({
        items: [
          {
            day: 2,
            title: '  Beach walk ',
            startTime: '07:30',
            location: 'Laboni',
            cost: 500,
            notes: 'Sunrise',
          },
          { day: 99, title: 'Late', startTime: '25:00', cost: -5 },
        ],
      }),
      3,
    )

    expect(items).toEqual([
      {
        dayNumber: 2,
        title: 'Beach walk',
        startTime: '07:30',
        location: 'Laboni',
        notes: 'Sunrise',
        cost: 500,
      },
      {
        dayNumber: 3,
        title: 'Late',
        startTime: null,
        location: null,
        notes: null,
        cost: null,
      },
    ])
  })

  it('returns an empty list for malformed JSON or shapes', () => {
    expect(parseAssistantPlan('not json', 3)).toEqual([])
    expect(parseAssistantPlan('{"items":"nope"}', 3)).toEqual([])
    expect(parseAssistantPlan('{"items":[{"title":""}]}', 3)).toEqual([])
    expect(parseAssistantPlan('[]', 3)).toEqual([])
  })

  it('caps item count and truncates long fields', () => {
    const many = Array.from({ length: 50 }, (_, index) => ({
      day: 1,
      title: `Item ${index} ${'x'.repeat(200)}`,
      notes: 'n'.repeat(400),
      location: 'l'.repeat(120),
    }))
    const items = parseAssistantPlan(JSON.stringify({ items: many }), 2)
    expect(items).toHaveLength(ASSISTANT_MAX_ITEMS)
    expect(items[0]!.title.length).toBeLessThanOrEqual(120)
    expect(items[0]!.notes!.length).toBeLessThanOrEqual(300)
    expect(items[0]!.location!.length).toBeLessThanOrEqual(80)
  })

  it('normalises single-digit hours and numeric strings', () => {
    const items = parseAssistantPlan(
      JSON.stringify({
        items: [{ day: '2', title: 'Tea', startTime: '7:05', cost: '250' }],
      }),
      3,
    )
    expect(items[0]).toMatchObject({ dayNumber: 2, startTime: '07:05', cost: 250 })
  })
})

describe('validateAssistantRequest', () => {
  const base = {
    destination: "Cox's Bazar",
    travellers: 3,
    budget: 12000,
    startDate: '2026-12-20',
    endDate: '2026-12-22',
    existing: ['Beach walk'],
    lang: 'bn',
  }

  it('accepts a well-formed request and computes dayCount', () => {
    expect(validateAssistantRequest(base)).toEqual({
      destination: "Cox's Bazar",
      travellers: 3,
      budget: 12000,
      startDate: '2026-12-20',
      endDate: '2026-12-22',
      existing: ['Beach walk'],
      lang: 'bn',
      dayCount: 3,
    })
  })

  it('rejects missing destination', () => {
    expect(validateAssistantRequest({})).toBeNull()
    expect(validateAssistantRequest(null)).toBeNull()
    expect(validateAssistantRequest({ destination: '   ' })).toBeNull()
  })

  it('sanitises out-of-range values', () => {
    expect(
      validateAssistantRequest({
        destination: 'Sylhet',
        travellers: 999,
        budget: -5,
        existing: Array(50).fill('x'),
        lang: 'fr',
        startDate: 'bad',
      }),
    ).toMatchObject({
      destination: 'Sylhet',
      travellers: 20,
      budget: null,
      dayCount: 1,
      lang: 'en',
    })
  })
})

describe('tripDayCount', () => {
  it('counts inclusive days and clamps the range', () => {
    expect(tripDayCount('2026-12-20', '2026-12-22')).toBe(3)
    expect(tripDayCount('2026-12-20', '2026-12-20')).toBe(1)
    expect(tripDayCount('2026-12-22', '2026-12-20')).toBe(1)
    expect(tripDayCount(null, '2026-12-20')).toBe(1)
    expect(tripDayCount('2026-01-01', '2027-01-01')).toBe(14)
  })
})

describe('buildAssistantMessages', () => {
  it('asks for JSON and includes the destination and language', () => {
    const messages = buildAssistantMessages(
      validateAssistantRequest({
        destination: 'Sylhet',
        travellers: 2,
        budget: 8000,
        dayCount: 2,
        existing: ['Tea garden'],
        lang: 'en',
      })!,
    )
    expect(messages[0]!.role).toBe('system')
    expect(messages[0]!.content).toContain('JSON')
    expect(messages[1]!.content).toContain('Sylhet')
    expect(messages[1]!.content).toContain('"day"')
  })
})
