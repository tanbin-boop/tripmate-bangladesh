import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Phone,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PortalLoading } from '../../components/RequireRole'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../context/auth'
import { useMyGuideProfile } from '../../hooks/useMyGuideProfile'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  bookingStatusLabel,
  bookingStatusTone,
  fetchGuideBookings,
  formatBookingDateRange,
  respondToGuideBooking,
} from '../../lib/bookings'
import type { Booking, BookingDecision, BookingStatus } from '../../lib/bookings'
import { formatBdt } from '../../lib/guideServices'

type BookingFilter = 'all' | 'pending' | 'accepted' | 'completed' | 'closed'

const filters: Array<{ value: BookingFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'completed', label: 'Completed' },
  { value: 'closed', label: 'Closed' },
]

function matchesFilter(booking: Booking, filter: BookingFilter) {
  if (filter === 'all') return true
  if (filter === 'accepted') {
    return booking.status === 'accepted' || booking.status === 'confirmed'
  }
  if (filter === 'closed') {
    return booking.status === 'rejected' || booking.status === 'cancelled'
  }
  return booking.status === filter
}

export function GuideBookingsPage() {
  usePageMeta({ title: 'Guide bookings', noindex: true })

  const { user } = useAuth()
  const { profile, loading: profileLoading, error: profileError } = useMyGuideProfile(user?.id)
  const { notify } = useToast()

  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [filter, setFilter] = useState<BookingFilter>('all')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    if (!profile) return

    let active = true

    fetchGuideBookings(profile.id).then((result) => {
      if (!active) return
      setBookings(result.data)
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [profile, reloadKey])

  const counts = useMemo(() => {
    const result: Record<BookingStatus, number> = {
      pending: 0,
      accepted: 0,
      rejected: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
    }
    for (const booking of bookings) result[booking.status] += 1
    return result
  }, [bookings])

  const visible = bookings.filter((booking) => matchesFilter(booking, filter))

  if (profileLoading || (profile && loading)) {
    return <PortalLoading label="Loading booking requests" />
  }

  if (profileError) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] bg-clay/10 p-5 text-[13px] leading-relaxed text-clay">
        <AlertCircle className="mb-2 h-5 w-5" aria-hidden="true" />
        {profileError}
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-brand">
          <BadgeCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-[24px] leading-tight font-extrabold tracking-[-0.04em]">
          Create your guide profile first.
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Booking requests appear here once travellers can find your guide profile.
        </p>
        <Link to="/guide/apply" className="btn btn-dark btn-sm mt-5">
          Start guide application
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function respond(booking: Booking, decision: BookingDecision) {
    if (
      decision === 'rejected' &&
      !window.confirm(`Decline ${booking.traveler_name ?? 'this traveller'}?`)
    ) {
      return
    }

    if (
      decision === 'cancelled' &&
      !window.confirm('Cancel this accepted booking?')
    ) {
      return
    }

    setBusyId(booking.id)
    setError('')

    const result = await respondToGuideBooking(
      booking.id,
      decision,
      notes[booking.id] ?? '',
    )

    setBusyId(null)

    if (result.error || !result.data) {
      setError(result.error ?? 'Could not update this booking.')
      return
    }

    setBookings((current) =>
      current.map((item) => (item.id === booking.id ? result.data! : item)),
    )
    notify(
      decision === 'accepted'
        ? 'Booking accepted.'
        : decision === 'rejected'
          ? 'Booking declined.'
          : decision === 'completed'
            ? 'Booking marked as completed.'
            : 'Booking cancelled.',
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Booking inbox</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Traveller <span className="serif-accent text-accent">requests.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Accept the trips that fit your calendar, decline the rest, and mark completed trips.
            Accepted dates are blocked automatically.
          </p>
        </div>
        <Link to="/guide/availability" className="btn btn-light btn-sm w-fit">
          Manage availability
        </Link>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <SummaryStat
          label="Pending"
          value={counts.pending}
          icon={Clock}
          tone="bg-warning-soft text-warning"
        />
        <SummaryStat
          label="Accepted"
          value={counts.accepted + counts.confirmed}
          icon={CheckCircle2}
          tone="bg-lime-soft text-brand"
        />
        <SummaryStat
          label="Completed"
          value={counts.completed}
          icon={CalendarDays}
          tone="bg-surface text-accent ring-1 ring-line"
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5 rounded-2xl border border-line bg-surface p-1.5 shadow-card">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`rounded-xl px-3.5 py-2 text-[11.5px] font-bold transition ${
              filter === item.value
                ? 'bg-forest text-cream'
                : 'text-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={refresh}
            className="font-bold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : null}

      {bookings.length === 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-brand">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-[22px] font-extrabold tracking-[-0.04em]">
            No booking requests yet.
          </h2>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
            When a traveller requests one of your services, it appears here with their dates and
            notes.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/guide/services" className="btn btn-dark btn-sm">
              Review services
            </Link>
            {profile.verification_status === 'approved' ? (
              <Link to={`/guides/${profile.id}`} className="btn btn-light btn-sm">
                View public profile
              </Link>
            ) : null}
          </div>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-line bg-surface px-4 py-6 text-center text-[12.5px] text-muted shadow-card">
          No bookings in this filter.
        </p>
      ) : (
        <div className="mt-5 space-y-3">
          {visible.map((booking) => {
            const isPending = booking.status === 'pending'
            const isAccepted =
              booking.status === 'accepted' || booking.status === 'confirmed'

            return (
              <article
                key={booking.id}
                className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-extrabold tracking-[-0.02em]">
                      {booking.traveler_name ?? 'Traveller'}
                    </p>
                    <p className="mt-0.5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" aria-hidden="true" />
                        Requested{' '}
                        {new Date(booking.created_at).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      {booking.traveler_phone ? (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          {booking.traveler_phone}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-3 py-1.5 text-2xs font-bold tracking-[0.12em] uppercase ${bookingStatusTone(booking.status)}`}
                  >
                    {bookingStatusLabel(booking.status)}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Fact
                    icon={CalendarDays}
                    label="Dates"
                    value={formatBookingDateRange(booking.start_date, booking.end_date)}
                  />
                  <Fact
                    icon={Clock}
                    label="Start time"
                    value={booking.start_time ? booking.start_time.slice(0, 5) : 'Flexible'}
                  />
                  <Fact
                    icon={Users}
                    label="Travellers"
                    value={String(booking.travellers)}
                  />
                  <Fact
                    icon={Wallet}
                    label="Agreed price"
                    value={formatBdt(booking.agreed_price_bdt)}
                  />
                </div>

                <div className="mt-4 rounded-2xl bg-canvas/55 px-4 py-3">
                  <p className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">
                    {booking.service?.title ?? booking.service_title ?? 'Guide service'}
                  </p>
                  {booking.conditions ? (
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/75">
                      {booking.conditions}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11.5px] text-muted">
                      No extra notes from the traveller.
                    </p>
                  )}
                </div>

                {isPending || isAccepted ? (
                  <label className="mt-4 block">
                    <span className="field-label">Note to traveller (optional)</span>
                    <textarea
                      value={notes[booking.id] ?? ''}
                      onChange={(event) =>
                        setNotes((current) => ({
                          ...current,
                          [booking.id]: event.target.value,
                        }))
                      }
                      rows={2}
                      maxLength={500}
                      placeholder={
                        isPending
                          ? 'Share a pickup point, timing detail, or a reason for declining.'
                          : 'Optional note for the completed or cancelled trip.'
                      }
                      className="field-control mt-1.5 resize-y"
                    />
                  </label>
                ) : null}

                {!isPending && booking.guide_response ? (
                  <p className="mt-3 rounded-2xl border border-pine/15 bg-lime-soft/50 px-4 py-3 text-[11.5px] leading-relaxed text-brand">
                    <span className="font-bold">Your note:</span> {booking.guide_response}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        onClick={() => respond(booking, 'rejected')}
                        disabled={busyId === booking.id}
                        className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {busyId === booking.id ? 'Saving…' : 'Decline'}
                      </button>
                      <button
                        type="button"
                        onClick={() => respond(booking, 'accepted')}
                        disabled={busyId === booking.id}
                        className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Accept booking
                      </button>
                    </>
                  ) : null}

                  {isAccepted ? (
                    <>
                      <button
                        type="button"
                        onClick={() => respond(booking, 'cancelled')}
                        disabled={busyId === booking.id}
                        className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancel booking
                      </button>
                      <button
                        type="button"
                        onClick={() => respond(booking, 'completed')}
                        disabled={busyId === booking.id}
                        className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark completed
                      </button>
                    </>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SummaryStat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string
  value: number
  icon: LucideIcon
  tone: string
}) {
  return (
    <div className="rounded-[1.35rem] border border-line bg-surface p-4 shadow-card">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="mt-3.5 text-2xs font-bold tracking-[0.14em] text-muted uppercase">
        {label}
      </p>
      <p className="mt-1 text-[20px] leading-none font-extrabold tracking-[-0.04em]">
        {value}
      </p>
    </div>
  )
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value: string
}) {
  return (
    <div>
      <p className="inline-flex items-center gap-1.5 text-2xs font-bold tracking-[0.12em] text-muted uppercase">
        <Icon className="h-3 w-3" aria-hidden="true" />
        {label}
      </p>
      <p className="mt-1 text-[11.5px] font-semibold">{value}</p>
    </div>
  )
}
