import { describe, expect, it } from 'vitest'
import { mapRow } from './destinations'

const baseRow = {
  id: 'db-1',
  slug: 'kuakata',
  name: 'Kuakata',
  category: 'Beach',
  description: null,
  location: null,
  image_url: null,
  image_alt: null,
  best_time: null,
  starting_from: null,
  per_person_per_night: null,
  transport_from_dhaka: null,
  highlights: [],
  featured: true,
}

describe('mapRow image precedence', () => {
  it('prefers the database image over the built-in override (admin uploads win)', () => {
    const record = mapRow({
      ...baseRow,
      image_url: 'https://example.com/uploaded/kuakata-new.webp',
      image_alt: 'New sunset upload',
    })
    expect(record.image).toBe('https://example.com/uploaded/kuakata-new.webp')
    expect(record.imageAlt).toBe('New sunset upload')
  })

  it('falls back to the built-in override when the database has no image', () => {
    const record = mapRow({ ...baseRow, image_url: null })
    expect(record.image).toBe('/images/kuakata-2026.webp')
  })

  it('falls back to the override for an empty database image', () => {
    const record = mapRow({ ...baseRow, image_url: '  ' })
    expect(record.image).toBe('/images/kuakata-2026.webp')
  })
})
