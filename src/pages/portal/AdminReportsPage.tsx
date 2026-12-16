import { AlertCircle, Ban, Eye, EyeOff, Flag, RefreshCw, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/auth'
import { useToast } from '../../components/ui/toast'
import { usePageMeta } from '../../hooks/usePageMeta'
import { fetchAdminUsers, setAccountStatus } from '../../lib/admin'
import {
  fetchAdminReports,
  filterReportsByStatus,
  reportReasonLabel,
  setGuideHidden,
  updateReportStatus,
} from '../../lib/reports'
import type { AdminReport } from '../../lib/reports'

const filters = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
]

function statusTone(status: string) {
  if (status === 'open') return 'bg-warning-soft text-warning'
  if (status === 'reviewing') return 'bg-lime-soft text-brand'
  if (status === 'resolved') return 'bg-forest text-lime'
  return 'bg-line text-muted'
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AdminReportsPage() {
  usePageMeta({ title: 'Reports inbox', noindex: true })

  const { user } = useAuth()
  const { notify } = useToast()
  const [reports, setReports] = useState<AdminReport[]>([])
  const [guideStatusByUser, setGuideStatusByUser] = useState<Map<string, string>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [reloadKey, setReloadKey] = useState(0)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmingReportId, setConfirmingReportId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    Promise.all([fetchAdminReports(), fetchAdminUsers()]).then(([reportsResult, usersResult]) => {
      if (!active) return
      setReports(reportsResult.data ?? [])
      setError(reportsResult.error ?? usersResult.error ?? '')
      setGuideStatusByUser(
        new Map((usersResult.data ?? []).map((entry) => [entry.id, entry.account_status])),
      )
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [reloadKey])

  const visible = useMemo(() => filterReportsByStatus(reports, filter), [reports, filter])

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function changeStatus(
    report: AdminReport,
    status: 'reviewing' | 'resolved' | 'dismissed',
  ) {
    setBusyId(report.id)
    setError('')
    try {
      const result = await updateReportStatus(report.id, status, notes[report.id] ?? '', user?.id ?? null)
      if (result.error) {
        setError(result.error)
        return
      }
      setReports((current) =>
        current.map((entry) =>
          entry.id === report.id
            ? {
                ...entry,
                status,
                resolution_notes: (notes[report.id] ?? '').trim() || entry.resolution_notes,
              }
            : entry,
        ),
      )
      notify('Report updated.')
    } finally {
      setBusyId(null)
    }
  }

  async function suspendGuide(report: AdminReport) {
    if (!report.guideUserId) return
    setBusyId(report.id)
    setError('')
    try {
      const result = await setAccountStatus(report.guideUserId, 'suspended', user?.id ?? null)
      if (result.error) {
        setError(result.error)
        return
      }
      setGuideStatusByUser((current) => new Map(current).set(report.guideUserId!, 'suspended'))
      setConfirmingReportId(null)
      notify('Guide account suspended.')
    } finally {
      setBusyId(null)
    }
  }

  async function restoreGuide(report: AdminReport) {
    if (!report.guideUserId) return
    setBusyId(report.id)
    setError('')
    try {
      const result = await setAccountStatus(report.guideUserId, 'active', user?.id ?? null)
      if (result.error) {
        setError(result.error)
        return
      }
      setGuideStatusByUser((current) => new Map(current).set(report.guideUserId!, 'active'))
      notify('Guide account restored.')
    } finally {
      setBusyId(null)
    }
  }

  async function toggleGuideHidden(report: AdminReport) {
    setBusyId(report.id)
    setError('')
    try {
      const result = await setGuideHidden(report.target_id, !report.guideIsHidden, user?.id ?? null)
      if (result.error) {
        setError(result.error)
        return
      }
      setReports((current) =>
        current.map((entry) =>
          entry.id === report.id ? { ...entry, guideIsHidden: !entry.guideIsHidden } : entry,
        ),
      )
      notify(report.guideIsHidden ? 'Guide profile is visible again.' : 'Guide profile hidden.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Admin · reports</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Reports <span className="serif-accent text-accent">inbox.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Reports from travellers about guides. Review each one, note the outcome, and
            suspend or hide a guide profile when needed.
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
            <div key={item} className="h-36 animate-pulse rounded-[1.25rem] bg-surface/70" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center">
          <p className="text-[15px] font-extrabold tracking-[-0.03em]">No reports here.</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            {filter === 'all' ? 'Traveller reports will appear here.' : 'No reports match this status yet.'}
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {visible.map((report) => {
            const busy = busyId === report.id
            const guideStatus = report.guideUserId ? guideStatusByUser.get(report.guideUserId) : undefined
            const guideSuspended = guideStatus === 'suspended'
            const confirmingSuspend = confirmingReportId === report.id
            return (
              <li
                key={report.id}
                className="rounded-[1.25rem] border border-line bg-surface p-4 shadow-card sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-2.5 py-1 text-2xs font-bold tracking-[0.1em] text-[#8A5A00] uppercase">
                    <Flag className="h-3 w-3" aria-hidden="true" />
                    {reportReasonLabel(report.reason)}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.1em] uppercase ${statusTone(report.status)}`}
                  >
                    {report.status}
                  </span>
                  <span className="text-[10.5px] text-muted">{formatDateTime(report.created_at)}</span>
                </div>

                <p className="mt-2.5 text-[12.5px] text-muted">
                  <span className="font-semibold text-ink">{report.reporterName}</span> reported{' '}
                  <span className="font-semibold text-ink">
                    {report.guideName ?? `${report.target_type} ${report.target_id}`}
                  </span>
                </p>
                {report.details ? (
                  <p className="mt-1.5 rounded-xl bg-canvas px-3 py-2.5 text-[12.5px] leading-relaxed text-ink/80">
                    {report.details}
                  </p>
                ) : null}
                {report.resolution_notes ? (
                  <p className="mt-2 text-[11.5px] text-muted">
                    Resolution note: <span className="font-medium text-ink">{report.resolution_notes}</span>
                  </p>
                ) : null}

                <div className="mt-3 flex flex-col gap-2">
                  <label htmlFor={`note-${report.id}`} className="field-label">
                    Resolution note (optional)
                  </label>
                  <input
                    id={`note-${report.id}`}
                    type="text"
                    value={notes[report.id] ?? ''}
                    onChange={(event) =>
                      setNotes((current) => ({ ...current, [report.id]: event.target.value }))
                    }
                    placeholder="What did you decide?"
                    className="field-control"
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy || report.status === 'reviewing'}
                    onClick={() => void changeStatus(report, 'reviewing')}
                    className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Mark reviewing
                  </button>
                  <button
                    type="button"
                    disabled={busy || report.status === 'resolved'}
                    onClick={() => void changeStatus(report, 'resolved')}
                    className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    disabled={busy || report.status === 'dismissed'}
                    onClick={() => void changeStatus(report, 'dismissed')}
                    className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Dismiss
                  </button>
                </div>

                {report.target_type === 'guide' && report.guideUserId ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <span className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
                      Guide actions
                    </span>
                    {guideSuspended ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void restoreGuide(report)}
                        className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Restore account
                      </button>
                    ) : confirmingSuspend ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void suspendGuide(report)}
                          className="btn btn-sm bg-clay text-white disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Confirm suspend
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmingReportId(null)}
                          className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmingReportId(report.id)}
                        className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Suspend account
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleGuideHidden(report)}
                      className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {report.guideIsHidden ? (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Unhide profile
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Hide profile
                        </>
                      )}
                    </button>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
