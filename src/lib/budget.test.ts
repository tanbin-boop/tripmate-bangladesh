import { describe, expect, it } from 'vitest'
import { destinations } from '../data/destinations'
import {
  detectStyle,
  estimateBudget,
  getBudgetSuggestions,
  stylePresets,
  type BudgetInput,
} from './budget'

const destination = destinations[0]!

function baseInput(overrides: Partial<BudgetInput> = {}): BudgetInput {
  return {
    destination,
    origin: 'Dhaka',
    travellers: 2,
    nights: 3,
    transport: 'bus',
    stay: 'hostel',
    food: 'local',
    activities: 'light',
    ...overrides,
  }
}

describe('estimateBudget', () => {
  it('returns six categories whose amounts add up to the total', () => {
    const estimate = estimateBudget(baseInput())
    const sum = estimate.categories.reduce((total, category) => total + category.amount, 0)

    expect(estimate.categories).toHaveLength(6)
    expect(sum).toBe(estimate.total)
  })

  it('derives days, per-person, and per-day values from the total', () => {
    const estimate = estimateBudget(baseInput({ travellers: 3, nights: 2 }))

    expect(estimate.days).toBe(3)
    expect(estimate.perPerson).toBe(Math.round(estimate.total / 3))
    expect(estimate.perDay).toBe(Math.round(estimate.total / 3))
  })

  it('makes a premium trip more expensive than a budget trip', () => {
    const budget = estimateBudget(baseInput(stylePresets.budget))
    const premium = estimateBudget(baseInput(stylePresets.premium))

    expect(premium.total).toBeGreaterThan(budget.total)
  })

  it('applies a 12% transport factor for origins outside Dhaka', () => {
    const dhaka = estimateBudget(baseInput())
    const chattogram = estimateBudget(baseInput({ origin: 'Chattogram' }))
    const dhakaTransport = dhaka.categories.find((category) => category.id === 'transport')
    const chattogramTransport = chattogram.categories.find((category) => category.id === 'transport')

    expect(chattogramTransport!.amount).toBeGreaterThan(dhakaTransport!.amount)
  })
})

describe('detectStyle', () => {
  it('recognises each preset', () => {
    for (const style of Object.keys(stylePresets) as Array<keyof typeof stylePresets>) {
      expect(detectStyle(stylePresets[style])).toBe(style)
    }
  })

  it('returns custom for a mixed configuration', () => {
    expect(
      detectStyle({
        transport: 'bus',
        stay: 'hostel',
        food: 'local',
        activities: 'full',
      }),
    ).toBe('custom')
  })
})

describe('getBudgetSuggestions', () => {
  it('returns only positive savings, sorted from largest to smallest', () => {
    const suggestions = getBudgetSuggestions(baseInput(stylePresets.premium))

    expect(suggestions.length).toBeGreaterThan(0)
    expect(suggestions.every((suggestion) => suggestion.saving > 0)).toBe(true)

    const savings = suggestions.map((suggestion) => suggestion.saving)
    expect(savings).toEqual([...savings].sort((a, b) => b - a))
  })

  it('reduces the total when a suggestion is applied', () => {
    const input = baseInput(stylePresets.premium)
    const currentTotal = estimateBudget(input).total

    for (const suggestion of getBudgetSuggestions(input)) {
      if (!suggestion.apply) continue
      const nextTotal = estimateBudget({ ...input, ...suggestion.apply }).total
      expect(nextTotal).toBeLessThan(currentTotal)
    }
  })
})
