import { supabase } from './supabase'
import { toAppRoles } from './roles'
import type { AppRole } from './roles'

export type ProfileRow = {
  id: string
  full_name: string | null
  phone: string | null
  account_status: 'active' | 'suspended' | 'deactivated'
  created_at: string
}

export type AdminUser = ProfileRow & { roles: AppRole[] }

export type BookingRow = {
  id: string
  traveler_id: string
  guide_id: string
  service_id: string | null
  destination_slug: string | null
  start_date: string
  end_date: string
  travellers: number
  agreed_price_bdt: number
  status: string
  traveler_name: string | null
  traveler_phone: string | null
  service_title: string | null
  created_at: string
}

export type AdminBooking = BookingRow & { guideName: string }

export type TripRow = {
  id: string
  user_id: string
  title: string
  origin: string | null
  start_date: string | null
  end_date: string | null
  travellers: number
  budget: number | null
  status: string
  created_at: string
}

export type AdminTrip = TripRow & { ownerName: string }

export function mergeRoles(
  profiles: ProfileRow[],
  roleRows: Array<{ user_id: string; role: string }>,
): AdminUser[] {
  const grouped = new Map<string, Array<{ role: string }>>()
  for (const row of roleRows) {
    const list = grouped.get(row.user_id) ?? []
    list.push({ role: row.role })
    grouped.set(row.user_id, list)
  }
  return profiles.map((profile) => ({
    ...profile,
    roles: toAppRoles(grouped.get(profile.id)),
  }))
}

export function filterUsers(users: AdminUser[], query: string): AdminUser[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return users
  return users.filter(
    (user) =>
      user.full_name?.toLowerCase().includes(needle) ||
      user.phone?.toLowerCase().includes(needle),
  )
}

export function canSuspend(user: AdminUser, currentUserId: string | null | undefined): boolean {
  return user.id !== currentUserId && user.account_status === 'active'
}

/** Data-layer guard: an admin may never suspend their own account. */
export function canChangeStatus(
  userId: string,
  status: 'active' | 'suspended',
  adminId: string | null,
): boolean {
  return !(status === 'suspended' && adminId !== null && userId === adminId)
}

export function guideNameMap(rows: Array<{ id: string; display_name: string }>): Map<string, string> {
  return new Map(rows.map((row) => [row.id, row.display_name]))
}

export function ownerNameMap(rows: Array<{ id: string; full_name: string | null }>): Map<string, string> {
  return new Map(
    rows.map((row) => [row.id, row.full_name?.trim() ? row.full_name : 'Unknown traveller']),
  )
}

export function filterBookings<T extends { status: string }>(bookings: T[], status: string): T[] {
  if (status === 'all') return bookings
  return bookings.filter((booking) => booking.status === status)
}

export async function fetchAdminUsers() {
  const [profilesResult, rolesResult] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('user_roles').select('user_id, role'),
  ])

  if (profilesResult.error) {
    return { data: null, error: 'Could not load travellers. Try again.' }
  }
  if (rolesResult.error) {
    return { data: null, error: 'Could not load traveller roles. Try again.' }
  }

  const users = mergeRoles(
    (profilesResult.data ?? []) as ProfileRow[],
    (rolesResult.data ?? []) as Array<{ user_id: string; role: string }>,
  )
  return { data: users, error: null }
}

export async function setAccountStatus(
  userId: string,
  status: 'active' | 'suspended',
  adminId: string | null,
) {
  if (!canChangeStatus(userId, status, adminId)) {
    return { error: 'You cannot suspend your own account.' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({ account_status: status })
    .eq('id', userId)

  if (error) {
    return { error: 'Could not update this account. Try again.' }
  }

  // Best-effort audit trail — never block the admin action on logging.
  try {
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'account_status.update',
      resource_type: 'profile',
      resource_id: userId,
      after_value: { account_status: status },
    })
  } catch {
    // Intentionally ignored.
  }

  return { error: null }
}

export async function fetchAdminBookings() {
  const [bookingsResult, guidesResult] = await Promise.all([
    supabase.from('guide_bookings').select('*').order('created_at', { ascending: false }),
    supabase.from('guide_profiles').select('id, display_name'),
  ])

  if (bookingsResult.error) {
    return { data: null, error: 'Could not load bookings. Try again.' }
  }
  if (guidesResult.error) {
    return { data: null, error: 'Could not load guide names. Try again.' }
  }

  const names = guideNameMap((guidesResult.data ?? []) as Array<{ id: string; display_name: string }>)
  const data = ((bookingsResult.data ?? []) as BookingRow[]).map((booking) => ({
    ...booking,
    guideName: names.get(booking.guide_id) ?? 'Unknown guide',
  }))
  return { data, error: null }
}

export async function fetchAdminTrips() {
  const [tripsResult, profilesResult] = await Promise.all([
    supabase.from('trips').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, full_name'),
  ])

  if (tripsResult.error) {
    return { data: null, error: 'Could not load trips. Try again.' }
  }
  if (profilesResult.error) {
    return { data: null, error: 'Could not load traveller names. Try again.' }
  }

  const owners = ownerNameMap(
    (profilesResult.data ?? []) as Array<{ id: string; full_name: string | null }>,
  )
  const data = ((tripsResult.data ?? []) as TripRow[]).map((trip) => ({
    ...trip,
    ownerName: owners.get(trip.user_id) ?? 'Unknown traveller',
  }))
  return { data, error: null }
}
