import { describe, expect, it } from 'vitest'
import { collectLanguages, filterPublicGuides } from './guideDirectory'
import type { PublicGuide } from './guideDirectory'

const guides: PublicGuide[] = [
  {
    id: 'guide-1',
    display_name: 'Rafi Ahmed',
    bio: 'Tea gardens and hill trails around Sylhet.',
    base_location: 'Sylhet',
    languages: ['Bangla', 'English'],
    specialties: ['Tea gardens', 'Hiking'],
    years_experience: 6,
    profile_photo_url: null,
    cover_photo_url: null,
    service_areas: ['sylhet', 'sajek-valley'],
    starting_price_bdt: 4500,
  },
  {
    id: 'guide-2',
    display_name: 'Nusrat Jahan',
    bio: 'Beach walks and seafood around Cox’s Bazar.',
    base_location: "Cox's Bazar",
    languages: ['Bangla', 'Hindi'],
    specialties: ['Beaches', 'Food'],
    years_experience: 4,
    profile_photo_url: null,
    cover_photo_url: null,
    service_areas: ['coxs-bazar', 'saint-martin'],
    starting_price_bdt: 3200,
  },
]

describe('public guide directory helpers', () => {
  it('filters by destination slug', () => {
    const result = filterPublicGuides(guides, {
      query: '',
      destination: 'sajek-valley',
      language: '',
    })

    expect(result.map((guide) => guide.id)).toEqual(['guide-1'])
  })

  it('filters by language case-insensitively', () => {
    const result = filterPublicGuides(guides, {
      query: '',
      destination: '',
      language: 'english',
    })

    expect(result.map((guide) => guide.id)).toEqual(['guide-1'])
  })

  it('searches names, base locations, specialties, and bios', () => {
    expect(
      filterPublicGuides(guides, { query: 'seafood', destination: '', language: '' }).map(
        (guide) => guide.id,
      ),
    ).toEqual(['guide-2'])

    expect(
      filterPublicGuides(guides, { query: 'rafi', destination: '', language: '' }).map(
        (guide) => guide.id,
      ),
    ).toEqual(['guide-1'])
  })

  it('collects unique sorted languages', () => {
    expect(collectLanguages(guides)).toEqual(['Bangla', 'English', 'Hindi'])
  })
})
