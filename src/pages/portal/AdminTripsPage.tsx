import { AlertCircle, ArrowUpRight, CalendarDays, MapPin, RefreshCw, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../../hooks/usePageMeta'
import { fetchAdminTrips } from '../../lib/admin'
import type { AdminTrip } from '../../lib/admin'

function statusTone(status: string) {
  if (status === 'planned') return 'bg-lime-soft text-forest'
  if (status === 'completed') return 'bg-forest text-lime'
  if (status === 'cancelled') return 'bg-clay/10 text-clay'
  return 'bg-line text-muted'
}

function formatDate(value: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function AdminTripsPage() {
  usePageMeta({ title: 'All trips', noindex: true })

  const [trips, setTrips] = useState<AdminTrip[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    fetchAdminTrips().then((result) => {
      if (!active) return
      setTrips(result.data ?? [])
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [reloadKey])

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-pine">Admin · trips</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            All saved <span className="serif-accent text-pine">trips.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Every trip saved by travellers, site-wide. Read-only oversight — owners manage
            their own trips.
          </p>
        </div>
        <button type="button" onClick={refresh} className="btn btn-light btn-sm w-fit">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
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
            <div key={item} className="h-28 animate-pulse rounded-[1.25rem] bg-white/70" />
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-line bg-white/60 p-8 text-center">
          <p className="text-[15px] font-extrabold tracking-[-0.03em]">No trips saved yet.</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            Saved trip plans will appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {trips.map((trip) => (
            <li key={trip.id}>
              <Link
                to={`/trip/${trip.id}`}
                className="group flex flex-col gap-3 rounded-[1.25rem] border border-line bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-pine/25 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[14px] font-extrabold tracking-[-0.025em]">{trip.title}</p>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.1em] uppercase ${statusTone(trip.status)}`}
                    >
                      {trip.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-muted">
                    Owner: <span className="font-semibold text-ink">{trip.ownerName}</span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                    {trip.origin ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        From {trip.origin}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" aria-hidden="true" />
                      {formatDate(trip.start_date)} → {formatDate(trip.end_date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {trip.travellers} traveller{trip.travellers === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <p className="text-[15px] font-extrabold tracking-[-0.02em]">
                    {trip.budget != null ? `৳${Number(trip.budget).toLocaleString('en-IN')}` : '—'}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-pine">
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
