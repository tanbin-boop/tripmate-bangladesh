import { describe, expect, it } from 'vitest'
import { authErrorMessage } from './auth-errors'

describe('authErrorMessage', () => {
  it('maps known Supabase messages', () => {
    expect(authErrorMessage('Invalid login credentials')).toBe(
      'Email or password is incorrect.',
    )
    expect(authErrorMessage('Email not confirmed')).toBe(
      'Confirm your email address before logging in.',
    )
    expect(authErrorMessage('User already registered')).toBe(
      'An account with this email already exists. Try logging in.',
    )
  })

  it('matches messages case-insensitively when they are not exact', () => {
    expect(authErrorMessage('invalid login credentials')).toBe(
      'Email or password is incorrect.',
    )
    expect(authErrorMessage('Email RATE LIMIT exceeded')).toBe(
      'Too many attempts. Wait a minute and try again.',
    )
  })

  it('falls back to a safe message for unknown errors', () => {
    expect(authErrorMessage('totally unexpected failure')).toBe(
      'Something went wrong. Please try again.',
    )
  })
})
