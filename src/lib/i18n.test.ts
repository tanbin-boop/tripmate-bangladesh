import { describe, expect, it } from 'vitest'
import { nextLang, parseLang, resolve } from '../context/language'

describe('resolve', () => {
  it('returns Bengali when available', () => {
    expect(resolve('nav.home', 'bn')).toBe('হোম')
  })

  it('falls back to English for a missing Bengali key', () => {
    expect(resolve('nav.login', 'bn')).toBe('Log in')
  })

  it('returns English in English mode', () => {
    expect(resolve('nav.home', 'en')).toBe('Home')
  })
})

describe('nextLang / parseLang', () => {
  it('toggles en <-> bn', () => {
    expect(nextLang('en')).toBe('bn')
    expect(nextLang('bn')).toBe('en')
  })

  it('parses stored values, defaulting to en', () => {
    expect(parseLang('bn')).toBe('bn')
    expect(parseLang('en')).toBe('en')
    expect(parseLang('xx')).toBe('en')
    expect(parseLang(null)).toBe('en')
    expect(parseLang('')).toBe('en')
  })
})
