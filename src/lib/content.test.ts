import { describe, expect, it } from 'vitest'
import { parseHighlights, slugify, validateDestinationInput } from './content'

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify("Cox's Bazar")).toBe('cox-s-bazar')
    expect(slugify('  Saint  Martin ')).toBe('saint-martin')
    expect(slugify('!!!')).toBe('')
  })
})

describe('parseHighlights', () => {
  it('splits on commas/newlines and drops blanks', () => {
    expect(parseHighlights('Beach, surfing\n\nSunset')).toEqual(['Beach', 'surfing', 'Sunset'])
  })
})

describe('validateDestinationInput', () => {
  const base = { name: 'Sajek', slug: 'sajek', category: 'Mountains', starting_from: 1000 }

  it('accepts a valid input', () => {
    expect(validateDestinationInput(base)).toBeNull()
  })

  it('rejects missing required fields and negative prices', () => {
    expect(validateDestinationInput({ ...base, name: ' ' })).not.toBeNull()
    expect(validateDestinationInput({ ...base, slug: '' })).not.toBeNull()
    expect(validateDestinationInput({ ...base, category: '' })).not.toBeNull()
    expect(validateDestinationInput({ ...base, starting_from: -5 })).not.toBeNull()
  })
})
