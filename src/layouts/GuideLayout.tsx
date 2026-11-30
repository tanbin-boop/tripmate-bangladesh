import { BadgeCheck, Briefcase, CalendarDays, LayoutDashboard, UserRound } from 'lucide-react'
import { DashboardShell } from './DashboardShell'
import type { PortalNavItem } from './DashboardShell'

const nav: PortalNavItem[] = [
  { label: 'Overview', to: '/guide', icon: LayoutDashboard, end: true },
  { label: 'Verification', to: '/guide/verification', icon: BadgeCheck },
  { label: 'Services', to: '/guide/services', icon: Briefcase },
  { label: 'Bookings', to: '/guide/bookings', icon: CalendarDays },
  { label: 'Guide profile', to: '/guide/profile', icon: UserRound },
]

export function GuideLayout() {
  return (
    <DashboardShell
      portalLabel="Guide portal"
      title="Guide dashboard"
      loginPath="/guide/login"
      nav={nav}
    />
  )
}
