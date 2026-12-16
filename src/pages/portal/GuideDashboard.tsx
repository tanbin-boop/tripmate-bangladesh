import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Briefcase,
  CalendarDays,
  Check,
  Clock,
  Star,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { useMyGuideProfile } from '../../hooks/useMyGuideProfile'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  fetchGuideNotifications,
  markNotificationRead,
  verificationLabel,
  verificationTone,
} from '../../lib/guides'
import type { GuideNotification } from '../../lib/guides'
import { fetchGuideBookings } from '../../lib/bookings'
import { fetchGuideServices } from '../../lib/guideServices'
import { hasRole } from '../../lib/roles'

export function GuideDashboard() {
  usePageMeta({ title: 'Guide dashboard', noindex: true })

  const { user, profile, roles } = useAuth()
  const { profile: guideProfile, loading } = useMyGuideProfile(user?.id)
  const [notifications, setNotifications] = useState<GuideNotification[]>([])
  const [serviceCount, setServiceCount] = useState<number | null>(null)
  const [pendingBookings, setPendingBookings] = useState<number | null>(null)
  const isAdmin = hasRole(roles, 'admin')

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    guideProfile?.display_name?.trim().split(/\s+/)[0] ||
    user?.email?.split('@')[0] ||
    'guide'

  useEffect(() => {
    if (!user) return

    let active = true

    fetchGuideNotifications(user.id, 5).then((result) => {
      if (!active) return
      setNotifications(result.data)
    })

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    if (!guideProfile) return

    let active = true

    fetchGuideServices(guideProfile.id).then((result) => {
      if (!active) return
      setServiceCount(result.data.length)
    })

    fetchGuideBookings(guideProfile.id).then((result) => {
      if (!active) return
      setPendingBookings(
        result.data.filter((booking) => booking.status === 'pending').length,
      )
    })

    return () => {
      active = false
    }
  }, [guideProfile])

  async function markRead(id: string) {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id
          ? { ...notification, read_at: notification.read_at ?? new Date().toISOString() }
          : notification,
      ),
    )
    await markNotificationRead(id)
  }

  const approved = guideProfile?.verification_status === 'approved'
  const hasServices = (serviceCount ?? 0) > 0

  const stats = [
    {
      label: 'Verification',
      value: guideProfile ? verificationLabel(guideProfile.verification_status) : 'Not started',
      icon: BadgeCheck,
    },
    {
      label: 'Services',
      value: guideProfile ? (serviceCount === null ? '…' : String(serviceCount)) : '0',
      icon: Briefcase,
    },
    {
      label: 'Pending requests',
      value: pendingBookings === null ? '…' : String(pendingBookings),
      icon: CalendarDays,
    },
    { label: 'Rating', value: '—', icon: Star },
  ]

  const steps = [
    {
      title: 'Build your guide profile',
      description: 'Add your bio, languages, specialties, and service areas.',
      to: guideProfile ? '/guide/profile' : '/guide/apply',
      state: guideProfile ? 'Done' : 'Start',
      done: Boolean(guideProfile),
    },
    {
      title: 'Verify your identity',
      description: 'Upload a government ID for manual review by TripMate staff.',
      to: '/guide/verification',
      state:
        guideProfile?.verification_status === 'approved'
          ? 'Approved'
          : guideProfile?.verification_status === 'rejected'
            ? 'Action needed'
            : guideProfile
              ? 'In review'
              : 'Locked',
      done: guideProfile?.verification_status === 'approved',
    },
    {
      title: 'Publish your services',
      description: 'Set BDT pricing, group size, and what is included.',
      to: '/guide/services',
      state: hasServices ? (approved ? 'Live' : 'Draft') : 'Start',
      done: hasServices && approved,
    },
    {
      title: 'Set your availability',
      description: 'Mark dates you can guide and block the days you cannot.',
      to: '/guide/availability',
      state: guideProfile ? 'Open' : 'Locked',
      done: false,
    },
    {
      title: 'Manage booking requests',
      description: 'Accept, decline, and complete traveller bookings.',
      to: '/guide/bookings',
      state:
        pendingBookings === null
          ? '…'
          : pendingBookings > 0
            ? `${pendingBookings} pending`
            : 'Open',
      done: false,
    },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Guide workspace</span>
          <h1 className="mt-3 text-[clamp(1.9rem,4vw,3rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Welcome, <span className="serif-accent text-accent">{firstName}.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
            {guideProfile
              ? 'Manage your profile, services, and availability while you get ready for your first travellers.'
              : 'Create your guide profile and upload an identity document to join the review queue.'}
          </p>
        </div>

        {guideProfile ? (
          <span
            className={`inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] uppercase ${verificationTone(guideProfile.verification_status)}`}
          >
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {verificationLabel(guideProfile.verification_status)}
          </span>
        ) : (
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-lime-soft px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] text-brand uppercase">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Not started
          </span>
        )}
      </div>

      {isAdmin && !guideProfile ? (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 text-[12px] text-muted shadow-card sm:flex-row sm:items-center sm:justify-between">
          <span>
            You are viewing the guide portal as an admin. This account has no guide profile yet.
          </span>
          <div className="flex shrink-0 gap-2">
            <Link to="/admin/guides" className="btn btn-dark btn-sm">
              Review applications
            </Link>
            <Link to="/admin" className="btn btn-light btn-sm">
              Admin portal
            </Link>
          </div>
        </div>
      ) : null}

      {guideProfile?.verification_status === 'rejected' ? (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12px] leading-relaxed text-clay sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <span className="font-bold">Action needed:</span>{' '}
              {guideProfile.verification_notes ?? 'Update your profile or documents, then resubmit.'}
            </span>
          </span>
          <Link to="/guide/verification" className="btn btn-light btn-sm shrink-0">
            Fix application
          </Link>
        </div>
      ) : null}

      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-[1.35rem] border border-line bg-surface p-4 shadow-card"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft text-brand">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-2xs font-bold tracking-[0.14em] text-muted uppercase">
                {stat.label}
              </p>
              <p className="mt-1 text-[15px] leading-tight font-extrabold tracking-[-0.035em]">
                {loading ? '…' : stat.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Your next steps</h2>
              <p className="mt-1 text-[12px] text-muted">
                Profile, services, availability, and booking requests are live now.
              </p>
            </div>
          </div>

          {!guideProfile && !loading ? (
            <Link to="/guide/apply" className="btn btn-dark btn-sm mt-4 w-full sm:w-auto">
              Start guide application
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}

          <div className="mt-4 grid gap-2.5">
            {steps.map((step, index) => (
              <Link
                key={step.title}
                to={step.to}
                className="group flex items-start gap-3 rounded-2xl border border-line/80 bg-canvas/40 p-3.5 transition hover:border-pine/25 hover:bg-canvas"
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ring-1 ${
                    step.done
                      ? 'bg-forest text-lime ring-forest'
                      : 'bg-surface text-accent ring-line'
                  }`}
                >
                  {step.done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
                    {step.title}
                    <span
                      className={`rounded-full px-2 py-0.5 text-2xs font-bold tracking-[0.1em] uppercase ${
                        step.state === 'Action needed'
                          ? 'bg-clay/10 text-clay'
                          : step.done
                            ? 'bg-lime-soft text-brand'
                            : 'bg-surface text-muted ring-1 ring-line'
                      }`}
                    >
                      {step.state}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">
                    {step.description}
                  </span>
                </span>
                <ArrowUpRight
                  className="ml-auto h-3.5 w-3.5 shrink-0 text-muted transition group-hover:text-accent"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">Notifications</h2>
            </div>

            {notifications.length === 0 ? (
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                Nothing yet. Review updates will show up here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {notifications.map((notification) => {
                  const content = (
                    <>
                      <span className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                            notification.read_at ? 'bg-line' : 'bg-lime'
                          }`}
                        />
                        <span className="min-w-0">
                          <span className="block text-[11.5px] leading-snug font-bold">
                            {notification.title}
                          </span>
                          {notification.body ? (
                            <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted">
                              {notification.body}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <span className="mt-1.5 block text-2xs text-muted">
                        {new Date(notification.created_at).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </>
                  )

                  return (
                    <li key={notification.id}>
                      {notification.link ? (
                        <Link
                          to={notification.link}
                          onClick={() => {
                            if (!notification.read_at) void markRead(notification.id)
                          }}
                          className="block rounded-xl border border-line/70 bg-canvas/40 p-3 transition hover:border-pine/20"
                        >
                          {content}
                        </Link>
                      ) : (
                        <div className="rounded-xl border border-line/70 bg-canvas/40 p-3">
                          {content}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="rounded-[1.5rem] bg-forest p-5 text-cream shadow-soft sm:p-6">
            <span className="eyebrow text-lime">How review works</span>
            <ul className="mt-4 space-y-3 text-[12.5px] leading-relaxed text-cream/75">
              <li>Your profile stays private until an admin approves it.</li>
              <li>Identity documents are stored privately.</li>
              <li>Rejections include notes so you can fix and resubmit.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
