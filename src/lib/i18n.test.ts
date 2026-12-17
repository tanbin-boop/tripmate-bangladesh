import { describe, expect, it } from 'vitest'
import { budgetItemText, nextLang, parseLang, resolve } from '../context/language'
import { bn } from './locales/bn'
import { en } from './locales/en'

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

describe('sweep coverage', () => {
  it('every key except nav.login has a Bengali translation', () => {
    const missing = Object.keys(en).filter(
      (key) => key !== 'nav.login' && !bn[key as keyof typeof en],
    )
    expect(missing).toEqual([])
  })

  it('translates the expanded homepage and chrome surfaces', () => {
    expect(resolve('nav.signUp', 'bn')).toBe('সাইন আপ')
    expect(resolve('hero.titleAccent', 'bn')).toBe('পরিকল্পিত')
    expect(resolve('footer.budgetPlanner', 'bn')).toBe('বাজেট পরিকল্পনাকারী')
    expect(resolve('search.submit', 'bn')).toBe('আমার ভ্রমণ খুঁজুন')
  })
})

describe('budgetItemText', () => {
  it('localizes saved budget line categories', () => {
    expect(budgetItemText('transport', 'Transport', 'bn')).toBe('পরিবহন')
    expect(budgetItemText('accommodation', 'Accommodation', 'en')).toBe('Accommodation')
    expect(budgetItemText('activities', 'Local & activities', 'en')).toBe('Local & activities')
    expect(budgetItemText('activities', 'Local & activities', 'bn')).toBe('স্থানীয় পরিবহন ও কার্যকলাপ')
  })

  it('keeps personalized guide labels and unknown fallbacks', () => {
    expect(budgetItemText('guide', 'Guide: Hills Walk', 'bn')).toBe('Guide: Hills Walk')
    expect(budgetItemText('other', null, 'en')).toBe('other')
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
