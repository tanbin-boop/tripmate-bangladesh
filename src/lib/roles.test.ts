import { describe, expect, it } from 'vitest'
import { hasRole, isAppRole, roleLabel, toAppRoles } from './roles'

describe('roles', () => {
  it('accepts known roles only', () => {
    expect(isAppRole('traveler')).toBe(true)
    expect(isAppRole('guide')).toBe(true)
    expect(isAppRole('admin')).toBe(true)
    expect(isAppRole('owner')).toBe(false)
    expect(isAppRole(null)).toBe(false)
  })

  it('deduplicates and filters role rows', () => {
    expect(
      toAppRoles([
        { role: 'traveler' },
        { role: 'guide' },
        { role: 'traveler' },
        { role: 'unknown' },
      ]),
    ).toEqual(['traveler', 'guide'])
  })

  it('handles empty input', () => {
    expect(toAppRoles(null)).toEqual([])
    expect(toAppRoles(undefined)).toEqual([])
  })

  it('checks membership', () => {
    expect(hasRole(['traveler', 'admin'], 'admin')).toBe(true)
    expect(hasRole(['traveler'], 'guide')).toBe(false)
  })

  it('labels roles for the UI', () => {
    expect(roleLabel('traveler')).toBe('Traveller')
    expect(roleLabel('guide')).toBe('Guide')
    expect(roleLabel('admin')).toBe('Admin')
  })
})
