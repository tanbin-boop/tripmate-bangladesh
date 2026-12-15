import {
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Flag,
  History,
  LayoutDashboard,
  Map,
  Users,
  UserRound,
} from 'lucide-react'
import { DashboardShell } from './DashboardShell'
import type { PortalNavItem } from './DashboardShell'

const nav: PortalNavItem[] = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Guide applications', to: '/admin/guides', icon: BadgeCheck },
  { label: 'Travellers', to: '/admin/users', icon: Users },
  { label: 'Bookings', to: '/admin/bookings', icon: CalendarDays },
  { label: 'Trips', to: '/admin/trips', icon: Map },
  { label: 'Content', to: '/admin/content', icon: BookOpen },
  { label: 'Reports', to: '/admin/reports', icon: Flag },
  { label: 'Activity', to: '/admin/activity', icon: History },
  { label: 'Guide portal', to: '/guide', icon: UserRound },
]

export function AdminLayout() {
  return (
    <DashboardShell
      portalLabel="Administrator"
      title="Admin portal"
      loginPath="/admin/login"
      nav={nav}
    />
  )
}
