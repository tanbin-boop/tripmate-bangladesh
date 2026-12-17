import {
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  Compass,
  MapPin,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/ui/Reveal'
import { useAuth } from '../context/auth'
import { roleText, useLanguage } from '../context/language'
import { usePageMeta } from '../hooks/usePageMeta'
import { todayKey } from '../lib/calendar'
import { supabase } from '../lib/supabase'

export function Dashboard() {
  const { lang, t } = useLanguage()
  usePageMeta({ title: t('nav.dashboard'), noindex: true })

  const { user, profile, roles } = useAuth()
  const [counts, setCounts] = useState({ trips: 0, saved: 0, bookings: 0 })
  const [plannedSpend, setPlannedSpend] = useState(0)
  const [nextTrip, setNextTrip] = useState<{ id: string; title: string; startDate: string } | null>(
    null,
  )

  useEffect(() => {
    if (!user) return
    const userId = user.id
    let active = true

    async function load() {
      const today = todayKey()
      const [trips, saved, bookings, spendRows, nextTripResult] = await Promise.all([
        supabase.from('trips').select('id', { count: 'exact', head: true }).eq('user_id', userId),
        supabase
          .from('saved_destinations')
          .select('destination_id', { count: 'exact', head: true })
          .eq('user_id', userId),
        supabase
          .from('guide_bookings')
          .select('id', { count: 'exact', head: true })
          .eq('traveler_id', userId),
        supabase
          .from('trips')
          .select('budget')
          .eq('user_id', userId)
          .neq('status', 'cancelled'),
        supabase
          .from('trips')
          .select('id, title, start_date')
          .eq('user_id', userId)
          .neq('status', 'cancelled')
          .gte('start_date', today)
          .order('start_date', { ascending: true })
          .limit(1)
          .maybeSingle(),
      ])

      if (!active) return
      setCounts({
        trips: trips.count ?? 0,
        saved: saved.count ?? 0,
        bookings: bookings.count ?? 0,
      })
      setPlannedSpend(
        (spendRows.data ?? []).reduce(
          (sum, row) => sum + Number((row as { budget: number | null }).budget ?? 0),
          0,
        ),
      )
      const upcoming = nextTripResult.data as
        | { id: string; title: string; start_date: string }
        | null
      setNextTrip(
        upcoming ? { id: upcoming.id, title: upcoming.title, startDate: upcoming.start_date } : null,
      )
    }

    void load()

    return () => {
      active = false
    }
  }, [user])

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || t('role.traveller')
  const joinedAt = profile?.created_at ?? user?.created_at
  const memberSince = joinedAt
    ? new Date(joinedAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    : '—'

  const stats = [
    { label: t('dash.tripsPlanned'), value: counts.trips, icon: CalendarDays, to: '/saved-trips' },
    { label: t('dash.guideBookings'), value: counts.bookings, icon: Compass, to: '/bookings' },
    { label: t('saved.savedDestinations'), value: counts.saved, icon: Bookmark, to: '/saved-trips' },
    { label: t('dash.memberSince'), value: memberSince, icon: UserRound, to: '/profile' },
    {
      label: t('dash.plannedSpend'),
      value: `৳${plannedSpend.toLocaleString('en-IN')}`,
      icon: Wallet,
      to: '/saved-trips',
    },
    {
      label: t('dash.nextTrip'),
      value: nextTrip
        ? new Date(`${nextTrip.startDate}T00:00:00`).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
          })
        : '—',
      sub: nextTrip ? nextTrip.title : t('dash.noUpcoming'),
      icon: MapPin,
      to: nextTrip ? `/trip/${nextTrip.id}` : '/saved-trips',
    },
  ]

  const actions = [
    {
      label: t('nav.planTrip'),
      description: t('dash.actPlanDesc'),
      to: '/plan-trip',
      icon: Compass,
    },
    {
      label: t('hero.browseDestinations'),
      description: t('dash.actBrowseDesc'),
      to: '/destinations',
      icon: MapPin,
    },
    {
      label: t('nav.myBookings'),
      description: t('dash.actBookingsDesc'),
      to: '/bookings',
      icon: CalendarDays,
    },
    {
      label: t('footer.budgetPlanner'),
      description: t('dash.actBudgetDesc'),
      to: '/budget-planner',
      icon: Wallet,
    },
    {
      label: t('dash.actProfile'),
      description: t('dash.actProfileDesc'),
      to: '/profile',
      icon: UserRound,
    },
  ]

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                  aria-hidden="true"
                />
                {t('nav.dashboard')}
              </span>
              <h1 className="mt-4 text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
                {t('dash.welcomeStart')} <span className="serif-accent text-accent">{firstName}.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
                {t('dash.intro')}
              </p>
            </div>
            <Link to="/plan-trip" className="btn btn-dark btn-sm w-fit">
              {t('nav.planTrip')}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <Link
                key={stat.label}
                to={stat.to}
                className="group rounded-[1.5rem] border border-line bg-surface p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime-soft text-brand">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-4 text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
                  {stat.label}
                </p>
                <p className="mt-1 text-[24px] leading-none font-extrabold tracking-[-0.04em]">
                  {stat.value}
                </p>
                {'sub' in stat && stat.sub ? (
                  <p className="mt-1.5 truncate text-[11.5px] font-medium text-muted">{stat.sub}</p>
                ) : null}
              </Link>
            )
          })}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <h2 className="text-[18px] font-extrabold tracking-[-0.03em]">{t('dash.quickActions')}</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {actions.map((action) => {
                const Icon = action.icon
                return (
                  <Link
                    key={action.label}
                    to={action.to}
                    className="group flex items-start gap-3 rounded-2xl border border-line/80 bg-canvas/40 p-4 transition hover:border-pine/25 hover:bg-canvas"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-accent ring-1 ring-line">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="flex items-center gap-1 text-[13px] font-bold">
                        {action.label}
                        <ArrowUpRight
                          className="h-3 w-3 text-muted transition group-hover:text-accent"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">
                        {action.description}
                      </span>
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-forest p-6 text-cream shadow-soft sm:p-8">
            <span className="eyebrow text-lime">{t('dash.account')}</span>
            <p className="mt-3 truncate text-[17px] font-extrabold tracking-[-0.03em]">
              {profile?.full_name?.trim() || user?.email?.split('@')[0] || t('role.traveller')}
            </p>
            <p className="mt-1 truncate text-[12.5px] text-cream/60">{user?.email}</p>

            <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-cream/75">{t('trip.statusLabel')}</span>
                <span className="font-bold text-lime">{t('dash.active')}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-cream/75">{t('dash.role')}</span>
                <span className="font-bold">
                  {roles.length ? roles.map((r) => roleText(r, lang)).join(' · ') : t('role.traveller')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-cream/75">{t('dash.memberSince')}</span>
                <span className="font-bold">{memberSince}</span>
              </div>
            </div>

            <Link to="/profile" className="btn btn-ghost-light btn-sm mt-6 w-full">
              {t('dash.manageProfile')}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <p className="mt-8 text-[11.5px] leading-relaxed text-muted">
          {t('dash.footNote')}
        </p>
      </div>
    </section>
  )
}
