import { AlertCircle, ArrowUpRight, CalendarDays, MapPin, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  fetchGuideApplications,
  verificationLabel,
  verificationTone,
} from '../../lib/guides'
import type { GuideApplicationFilter, GuideProfile } from '../../lib/guides'

const filters: Array<{ value: GuideApplicationFilter; label: string }> = [
  { value: 'open', label: 'Open' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Needs changes' },
  { value: 'all', label: 'All' },
]

export function AdminGuideQueue() {
  usePageMeta({ title: 'Guide applications', noindex: true })

  const [filter, setFilter] = useState<GuideApplicationFilter>('open')
  const [applications, setApplications] = useState<GuideProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    fetchGuideApplications(filter).then((result) => {
      if (!active) return
      setApplications(result.data)
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [filter, reloadKey])

  function changeFilter(value: GuideApplicationFilter) {
    if (value === filter) return
    setLoading(true)
    setFilter(value)
  }

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Admin · guides</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            The review <span className="serif-accent text-accent">queue.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Check each guide’s profile, identity document, and service areas. Approval is manual
            and always leaves an audit trail.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="btn btn-light btn-sm w-fit"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => changeFilter(item.value)}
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
          <button
            type="button"
            onClick={refresh}
            className="font-bold underline underline-offset-2"
          >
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
      ) : applications.length === 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center">
          <p className="text-[15px] font-extrabold tracking-[-0.03em]">Nothing in this queue.</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            {filter === 'open'
              ? 'New guide applications will appear here.'
              : 'No applications match this filter yet.'}
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {applications.map((application) => (
            <li key={application.id}>
              <Link
                to={`/admin/guides/${application.id}`}
                className="group flex flex-col gap-3 rounded-[1.25rem] border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-pine/25 sm:flex-row sm:items-center sm:gap-4"
              >
                {application.profile_photo_url ? (
                  <img
                    src={application.profile_photo_url}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-lime-soft text-[18px] font-extrabold text-brand">
                    {application.display_name.slice(0, 1).toUpperCase()}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[14px] font-extrabold tracking-[-0.025em]">
                      {application.display_name}
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.1em] uppercase ${verificationTone(application.verification_status)}`}
                    >
                      {verificationLabel(application.verification_status)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {application.base_location || 'Location not set'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" aria-hidden="true" />
                      {new Date(application.created_at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  {application.languages.length ? (
                    <p className="mt-1.5 line-clamp-1 text-[10.5px] text-muted">
                      {application.languages.join(' · ')}
                    </p>
                  ) : null}
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-accent">
                  Review
                  <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
