import { describe, expect, it } from 'vitest'
import { DESTINATION_COORDS, pinsForSlugs } from './destinationCoords'

describe('DESTINATION_COORDS', () => {
  it('covers all nine seeded destinations', () => {
    const slugs = [
      'bandarban', 'coxs-bazar', 'kuakata', 'old-dhaka', 'saint-martin',
      'sajek-valley', 'sundarbans', 'sylhet', 'tanguar-haor',
    ]
    for (const slug of slugs) {
      expect(DESTINATION_COORDS[slug], slug).toBeDefined()
      expect(DESTINATION_COORDS[slug]?.lat).toBeGreaterThan(20)
      expect(DESTINATION_COORDS[slug]?.lat).toBeLessThan(27)
    }
  })
})

describe('pinsForSlugs', () => {
  it('maps known slugs in order and skips unknown ones', () => {
    const pins = pinsForSlugs([
      { slug: 'sylhet', name: 'Sylhet' },
      { slug: 'unknown-place', name: 'Nowhere' },
      { slug: 'sajek-valley', name: 'Sajek Valley' },
    ])
    expect(pins.map((pin) => pin.label)).toEqual(['Sylhet', 'Sajek Valley'])
    expect(pins[0]?.lat).toBe(DESTINATION_COORDS['sylhet']?.lat)
  })

  it('returns [] for empty input', () => {
    expect(pinsForSlugs([])).toEqual([])
  })
})
