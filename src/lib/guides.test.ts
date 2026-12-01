import { describe, expect, it } from 'vitest'
import {
  documentTypeLabel,
  formatList,
  parseList,
  verificationLabel,
  verificationTone,
} from './guides'

describe('guide helpers', () => {
  it('parses comma-separated lists, trimming and deduplicating', () => {
    expect(parseList('Bangla, English,  Bangla , Hindi')).toEqual([
      'Bangla',
      'English',
      'Hindi',
    ])
    expect(parseList('   ')).toEqual([])
  })

  it('formats lists for form fields', () => {
    expect(formatList(['Bangla', 'English'])).toBe('Bangla, English')
  })

  it('labels verification statuses', () => {
    expect(verificationLabel('pending')).toBe('Pending review')
    expect(verificationLabel('under_review')).toBe('Under review')
    expect(verificationLabel('approved')).toBe('Approved')
    expect(verificationLabel('rejected')).toBe('Needs changes')
    expect(verificationLabel('suspended')).toBe('Suspended')
  })

  it('uses distinct tones for approved and rejected states', () => {
    expect(verificationTone('approved')).toContain('bg-forest')
    expect(verificationTone('rejected')).toContain('text-clay')
  })

  it('labels document types', () => {
    expect(documentTypeLabel('national_id')).toBe('National ID')
    expect(documentTypeLabel('passport')).toBe('Passport')
    expect(documentTypeLabel('driving_license')).toBe('Driving licence')
    expect(documentTypeLabel('other')).toBe('Other document')
  })
})
