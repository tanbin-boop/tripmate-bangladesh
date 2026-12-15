import { describe, expect, it } from 'vitest'
import {
  canChangeStatus,
  canSuspend,
  filterBookings,
  filterUsers,
  guideNameMap,
  mergeRoles,
  ownerNameMap,
} from './admin'

const profiles = [
  { id: 'u1', full_name: 'Amina Rahman', phone: '01711', account_status: 'active', created_at: 'x' },
  { id: 'u2', full_name: 'Tanvir Hasan', phone: '01822', account_status: 'suspended', created_at: 'y' },
]
const roleRows = [
  { user_id: 'u1', role: 'traveler' },
  { user_id: 'u2', role: 'traveler' },
  { user_id: 'u2', role: 'guide' },
]

describe('mergeRoles', () => {
  it('attaches grouped roles per user', () => {
    const users = mergeRoles(profiles as never, roleRows)
    expect(users[0]?.roles).toEqual(['traveler'])
    expect(users[1]?.roles).toEqual(expect.arrayContaining(['traveler', 'guide']))
  })
})

describe('filterUsers', () => {
  const users = mergeRoles(profiles as never, roleRows)

  it('returns everyone for an empty query', () => {
    expect(filterUsers(users, '  ')).toHaveLength(2)
  })

  it('matches name and phone case-insensitively', () => {
    expect(filterUsers(users, 'amina').map((u) => u.id)).toEqual(['u1'])
    expect(filterUsers(users, '01822')).toEqual([expect.objectContaining({ id: 'u2' })])
  })
})

describe('canSuspend', () => {
  const users = mergeRoles(profiles as never, roleRows)

  it('allows suspending another active user, never yourself or a suspended one', () => {
    expect(canSuspend(users[0]!, 'admin-1')).toBe(true)
    expect(canSuspend(users[0]!, 'u1')).toBe(false)
    expect(canSuspend(users[1]!, 'admin-1')).toBe(false)
  })
})

describe('canChangeStatus', () => {
  it('blocks self-suspension at the data layer, allows everything else', () => {
    expect(canChangeStatus('u1', 'suspended', 'u1')).toBe(false)
    expect(canChangeStatus('u1', 'suspended', 'admin-1')).toBe(true)
    expect(canChangeStatus('u1', 'active', 'u1')).toBe(true)
    expect(canChangeStatus('u1', 'suspended', null)).toBe(true)
  })
})

describe('guideNameMap / ownerNameMap', () => {
  it('maps ids to display names with fallbacks', () => {
    expect(guideNameMap([{ id: 'g1', display_name: 'Rafi' }]).get('g1')).toBe('Rafi')
    expect(ownerNameMap([{ id: 'u1', full_name: 'Amina' }]).get('missing')).toBeUndefined()
  })
})

describe('filterBookings', () => {
  const bookings = [
    { id: 'b1', status: 'pending' },
    { id: 'b2', status: 'accepted' },
  ] as never[]

  it("'all' returns everything; a status filters exactly", () => {
    expect(filterBookings(bookings, 'all')).toHaveLength(2)
    expect(filterBookings(bookings, 'accepted')).toHaveLength(1)
  })
})
