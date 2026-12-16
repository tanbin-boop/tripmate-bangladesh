import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Flag,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { usePageMeta } from '../../hooks/usePageMeta'
import { fetchGuideApplications } from '../../lib/guides'

const actions = [
  {
    title: 'Review guide applications',
    description: 'Check identity documents and approve or reject guides.',
    to: '/admin/guides',
    phase: 'Live',
  },
  {
    title: 'Manage travellers',
    description: 'Search accounts, suspend abuse, and restore access.',
    to: '/admin/users',
    phase: 'Phase G',
  },
  {
    title: 'Oversee bookings',
    description: 'Inspect requests, statuses, and disputed bookings.',
    to: '/admin/bookings',
    phase: 'Phase G',
  },
  {
    title: 'Moderate reports',
    description: 'Resolve reports on guides, reviews, and listings.',
    to: '/admin/reports',
    phase: 'Phase H',
  },
]

const liveChecks = [
  'Admin-only sign-in uses the user_roles table',
  'Row Level Security protects every guide table',
  'Guide decisions write to the audit log',
  'Private guide documents are not public',
]

export function AdminDashboard() {
  usePageMeta({ title: 'Admin dashboard', noindex: true })

  const { user, profile } = useAuth()
  const [openCount, setOpenCount] = useState<number | null>(null)
  const name = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Admin'

  useEffect(() => {
    let active = true

    fetchGuideApplications('open').then((result) => {
      if (!active) return
      setOpenCount(result.data.length)
    })

    return () => {
      active = false
    }
  }, [])

  const stats = [
    {
      label: 'Guide applications',
      value: openCount === null ? '…' : `${openCount} open`,
      icon: BadgeCheck,
    },
    { label: 'Travellers', value: '0', icon: Users },
    { label: 'Guide bookings', value: '0', icon: CalendarDays },
    { label: 'Open reports', value: '0', icon: Flag },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Operations</span>
          <h1 className="mt-3 text-[clamp(1.9rem,4vw,3rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Admin <span className="serif-accent text-accent">control room.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
            Signed in as {name}. Guide applications and identity review are live now; the rest of
            the marketplace tools follow in later phases.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-lime-soft px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] text-brand uppercase">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Guide review live
        </span>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-[1.35rem] border border-line bg-surface p-4 shadow-card"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-lime">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-2xs font-bold tracking-[0.14em] text-muted uppercase">
                {stat.label}
              </p>
              <p className="mt-1 text-[17px] leading-none font-extrabold tracking-[-0.035em]">
                {stat.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
          <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Admin shortcuts</h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {actions.map((action) => (
              <Link
                key={action.title}
                to={action.to}
                className="group rounded-2xl border border-line/80 bg-canvas/40 p-4 transition hover:border-pine/25 hover:bg-canvas"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold">{action.title}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-muted transition group-hover:text-accent"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-1 block text-[11.5px] leading-relaxed text-muted">
                  {action.description}
                </span>
                <span className="mt-2.5 inline-flex rounded-full bg-lime-soft px-2 py-0.5 text-2xs font-bold tracking-[0.1em] text-brand uppercase">
                  {action.phase}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-forest p-5 text-cream shadow-soft sm:p-6">
          <span className="eyebrow text-lime">Security baseline</span>
          <ul className="mt-4 grid gap-2.5">
            {liveChecks.map((check) => (
              <li key={check} className="flex items-start gap-2 text-[12px] leading-relaxed">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-lime"
                  aria-hidden="true"
                />
                <span className="text-cream/75">{check}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-cream/70">
            Admin accounts are created manually in Supabase and can never be self-registered from
            the public site.
          </p>
        </div>
      </div>
    </div>
  )
}
