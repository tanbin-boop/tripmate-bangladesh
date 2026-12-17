import { AlertCircle, CalendarDays, MapPin, Phone, RefreshCw, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { usePageMeta } from '../../hooks/usePageMeta'
import { fetchAdminBookings, filterBookings } from '../../lib/admin'
import type { AdminBooking } from '../../lib/admin'

const filters = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

function statusTone(status: string) {
  if (status === 'pending') return 'bg-warning-soft text-warning'
  if (status === 'accepted' || status === 'confirmed') return 'bg-lime-soft text-brand'
  if (status === 'completed') return 'bg-forest text-lime'
  if (status === 'rejected' || status === 'cancelled') return 'bg-clay/10 text-clay'
  return 'bg-line text-muted'
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function AdminBookingsPage() {
  usePageMeta({ title: 'Guide bookings', noindex: true })

  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    fetchAdminBookings().then((result) => {
      if (!active) return
      setBookings(result.data ?? [])
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [reloadKey])

  const visible = useMemo(() => filterBookings(bookings, filter), [bookings, filter])

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Admin · bookings</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Guide booking <span className="serif-accent text-accent">oversight.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Every booking request across the marketplace. Guides and travellers manage their
            own requests; this page is read-only oversight.
          </p>
        </div>
        <button type="button" onClick={refresh} className="btn btn-light btn-sm w-fit">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            aria-pressed={filter === item.value}
            className={`rounded-full px-3.5 py-2 text-[11px] font-bold transition ${
              filter === item.value
                ? 'bg-forest text-cream'
                : 'border border-line bg-surface text-muted hover:border-pine/25 hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={refresh} className="font-bold underline underline-offset-2">
            Try again
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-5 grid gap-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-[1.25rem] bg-surface/70" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center">
          <p className="text-[15px] font-extrabold tracking-[-0.03em]">No bookings here.</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            {filter === 'all' ? 'Booking requests will appear here.' : 'No bookings match this status yet.'}
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {visible.map((booking) => (
            <li
              key={booking.id}
              className="flex flex-col gap-3 rounded-[1.25rem] border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-[14px] font-extrabold tracking-[-0.025em]">
                    {booking.service_title || 'Guide booking'}
                  </p>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.1em] uppercase ${statusTone(booking.status)}`}
                  >
                    {booking.status}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  Guide: <span className="font-semibold text-ink">{booking.guideName}</span> · Traveller:{' '}
                  <span className="font-semibold text-ink">{booking.traveler_name || 'Unknown traveller'}</span>
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                  {booking.traveler_phone ? (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" aria-hidden="true" />
                      {booking.traveler_phone}
                    </span>
                  ) : null}
                  {booking.destination_slug ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {booking.destination_slug}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" aria-hidden="true" />
                    {formatDate(booking.start_date)} → {formatDate(booking.end_date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    {booking.travellers} traveller{booking.travellers === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
              <p className="shrink-0 text-[15px] font-extrabold tracking-[-0.02em]">
                ৳{booking.agreed_price_bdt.toLocaleString('en-US')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
