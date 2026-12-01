import {
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CalendarRange,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../context/auth'
import { hasRole } from '../lib/roles'
import { DashboardShell } from './DashboardShell'
import type { PortalNavItem } from './DashboardShell'

const baseNav: PortalNavItem[] = [
  { label: 'Overview', to: '/guide', icon: LayoutDashboard, end: true },
  { label: 'Verification', to: '/guide/verification', icon: BadgeCheck },
  { label: 'Services', to: '/guide/services', icon: Briefcase },
  { label: 'Availability', to: '/guide/availability', icon: CalendarRange },
  { label: 'Bookings', to: '/guide/bookings', icon: CalendarDays },
  { label: 'Guide profile', to: '/guide/profile', icon: UserRound },
]

export function GuideLayout() {
  const { roles } = useAuth()
  const nav = hasRole(roles, 'admin')
    ? [...baseNav, { label: 'Admin portal', to: '/admin', icon: ShieldCheck }]
    : baseNav

  return (
    <DashboardShell
      portalLabel="Guide portal"
      title="Guide dashboard"
      loginPath="/guide/login"
      nav={nav}
    />
  )
}
