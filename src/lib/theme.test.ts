import { describe, expect, it } from 'vitest'
import { nextTheme, parseStoredTheme, resolveTheme } from '../context/theme'

describe('theme helpers', () => {
  it('parses only stored light or dark values', () => {
    expect(parseStoredTheme('dark')).toBe('dark')
    expect(parseStoredTheme('light')).toBe('light')
    expect(parseStoredTheme('system')).toBeNull()
    expect(parseStoredTheme('')).toBeNull()
    expect(parseStoredTheme(null)).toBeNull()
  })

  it('falls back to the system preference when nothing valid is stored', () => {
    expect(resolveTheme(null, true)).toBe('dark')
    expect(resolveTheme(null, false)).toBe('light')
    expect(resolveTheme('bogus', true)).toBe('dark')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('toggles between light and dark', () => {
    expect(nextTheme('light')).toBe('dark')
    expect(nextTheme('dark')).toBe('light')
  })
})
