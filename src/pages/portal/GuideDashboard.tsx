import {
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Clock,
  Star,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { usePageMeta } from '../../hooks/usePageMeta'

const stats = [
  { label: 'Verification', value: 'Not started', icon: BadgeCheck },
  { label: 'Services', value: '0', icon: Briefcase },
  { label: 'Bookings', value: '0', icon: CalendarDays },
  { label: 'Rating', value: '—', icon: Star },
]

const steps = [
  {
    title: 'Build your guide profile',
    description: 'Add your bio, languages, specialties, and service areas.',
    to: '/guide/profile',
    phase: 'Phase B',
  },
  {
    title: 'Verify your identity',
    description: 'Upload a government ID for manual review by TripMate staff.',
    to: '/guide/verification',
    phase: 'Phase B',
  },
  {
    title: 'Publish your services',
    description: 'Set pricing, group size, and what is included.',
    to: '/guide/services',
    phase: 'Phase D',
  },
  {
    title: 'Manage booking requests',
    description: 'Accept, decline, and complete traveller bookings.',
    to: '/guide/bookings',
    phase: 'Phase E',
  },
]

export function GuideDashboard() {
  usePageMeta({ title: 'Guide dashboard', noindex: true })

  const { user, profile } = useAuth()
  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'guide'

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-pine">Guide workspace</span>
          <h1 className="mt-3 text-[clamp(1.9rem,4vw,3rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Welcome, <span className="serif-accent text-pine">{firstName}.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
            Your guide portal is set up and protected. The application flow unlocks in the next
            phase.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-lime-soft px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] text-forest uppercase">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Setup phase
        </span>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-[1.35rem] border border-line bg-white p-4 shadow-card"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft text-forest">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-[9.5px] font-bold tracking-[0.14em] text-muted uppercase">
                {stat.label}
              </p>
              <p className="mt-1 text-[17px] leading-none font-extrabold tracking-[-0.035em]">
                {stat.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[1.5rem] border border-line bg-white p-5 shadow-card sm:p-6">
          <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Your next steps</h2>
          <p className="mt-1 text-[12px] text-muted">
            These links are scaffolds for the upcoming guide application and marketplace phases.
          </p>
          <div className="mt-4 grid gap-2.5">
            {steps.map((step, index) => (
              <Link
                key={step.title}
                to={step.to}
                className="group flex items-start gap-3 rounded-2xl border border-line/80 bg-cream/40 p-3.5 transition hover:border-pine/25 hover:bg-cream"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[11px] font-extrabold text-pine ring-1 ring-line">
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
                    {step.title}
                    <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[8.5px] font-bold tracking-[0.1em] text-forest uppercase">
                      {step.phase}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">
                    {step.description}
                  </span>
                </span>
                <ArrowUpRight
                  className="ml-auto h-3.5 w-3.5 shrink-0 text-muted transition group-hover:text-pine"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-forest p-5 text-cream shadow-soft sm:p-6">
          <span className="eyebrow text-lime">What is live</span>
          <ul className="mt-4 space-y-3 text-[12.5px] leading-relaxed text-cream/75">
            <li>Secure guide-only sign-in and route protection.</li>
            <li>Role-based access enforced by the database.</li>
            <li>Private document storage prepared for verification.</li>
          </ul>
          <p className="mt-6 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-cream/45">
            Guide applications are manually reviewed. Approval is never automatic.
          </p>
        </div>
      </div>
    </div>
  )
}
