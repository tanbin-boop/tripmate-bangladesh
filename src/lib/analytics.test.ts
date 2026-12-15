import { describe, expect, it } from 'vitest'
import { analyticsConfig } from './analytics'

describe('analyticsConfig', () => {
  it('returns null when the website id is missing or blank', () => {
    expect(analyticsConfig({})).toBeNull()
    expect(analyticsConfig({ umamiWebsiteId: '' })).toBeNull()
    expect(analyticsConfig({ umamiWebsiteId: '   ' })).toBeNull()
  })

  it('defaults the script URL to Umami Cloud', () => {
    expect(analyticsConfig({ umamiWebsiteId: 'abc-123' })).toEqual({
      src: 'https://cloud.umami.is/script.js',
      websiteId: 'abc-123',
    })
  })

  it('honors a custom script URL and trims values', () => {
    expect(
      analyticsConfig({
        umamiWebsiteId: '  abc-123 ',
        umamiScriptUrl: ' https://example.com/umami.js ',
      }),
    ).toEqual({ src: 'https://example.com/umami.js', websiteId: 'abc-123' })
  })

  it('falls back to the default when the script URL is blank', () => {
    expect(
      analyticsConfig({ umamiWebsiteId: 'abc-123', umamiScriptUrl: '  ' })?.src,
    ).toBe('https://cloud.umami.is/script.js')
  })
})
