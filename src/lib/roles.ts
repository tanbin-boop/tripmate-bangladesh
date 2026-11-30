export type AppRole = 'traveler' | 'guide' | 'admin'

const appRoles: readonly AppRole[] = ['traveler', 'guide', 'admin']

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && (appRoles as readonly string[]).includes(value)
}

export function toAppRoles(rows: Array<{ role: string }> | null | undefined): AppRole[] {
  const roles = new Set<AppRole>()

  for (const row of rows ?? []) {
    if (isAppRole(row.role)) roles.add(row.role)
  }

  return [...roles]
}

export function hasRole(roles: readonly AppRole[], role: AppRole) {
  return roles.includes(role)
}

export function hasPortalAccess(roles: readonly AppRole[], portal: AppRole) {
  return hasRole(roles, portal) || (portal === 'guide' && hasRole(roles, 'admin'))
}

export function roleLabel(role: AppRole) {
  if (role === 'guide') return 'Guide'
  if (role === 'admin') return 'Admin'
  return 'Traveller'
}
