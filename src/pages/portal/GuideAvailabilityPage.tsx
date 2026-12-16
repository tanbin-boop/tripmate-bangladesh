import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PortalLoading } from '../../components/RequireRole'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../context/auth'
import { useMyGuideProfile } from '../../hooks/useMyGuideProfile'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  addMonths,
  buildMonthGrid,
  formatDateKey,
  isPastDateKey,
  monthLabel,
  startOfMonth,
  toDateKey,
  todayKey,
} from '../../lib/calendar'
import { verificationLabel, verificationTone } from '../../lib/guides'
import {
  clearGuideAvailability,
  fetchGuideAvailability,
  saveGuideAvailability,
} from '../../lib/guideServices'
import type { GuideAvailability, GuideAvailabilityStatus } from '../../lib/guideServices'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function GuideAvailabilityPage() {
  usePageMeta({ title: 'Guide availability', noindex: true })

  const { user } = useAuth()
  const { profile, loading, error } = useMyGuideProfile(user?.id)
  const { notify } = useToast()

  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [rows, setRows] = useState<Record<string, GuideAvailability>>({})
  const [loadingMonth, setLoadingMonth] = useState(true)
  const [loadedMonthKey, setLoadedMonthKey] = useState('')
  const [monthError, setMonthError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [savingDate, setSavingDate] = useState(false)

  const monthKey = toDateKey(month)

  useEffect(() => {
    if (!profile) return

    let active = true
    const start = startOfMonth(month)
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0)

    fetchGuideAvailability(profile.id, toDateKey(start), toDateKey(end)).then((result) => {
      if (!active) return

      const next: Record<string, GuideAvailability> = {}
      for (const row of result.data) next[row.date] = row

      setRows(next)
      setMonthError(result.error ?? '')
      setLoadedMonthKey(toDateKey(start))
      setLoadingMonth(false)
    })

    return () => {
      active = false
    }
  }, [profile, month, reloadKey])

  if (loading || (profile && (loadingMonth || loadedMonthKey !== monthKey))) {
    return <PortalLoading label="Loading availability" />
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] bg-clay/10 p-5 text-[13px] leading-relaxed text-clay">
        <AlertCircle className="mb-2 h-5 w-5" aria-hidden="true" />
        {error}
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-brand">
          <CalendarDays className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-[24px] leading-tight font-extrabold tracking-[-0.04em]">
          Create your guide profile first.
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Availability attaches to your guide profile. Create a profile, then mark the dates you
          can guide.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/guide/apply" className="btn btn-dark btn-sm">
            Start guide application
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link to="/guide/profile" className="btn btn-light btn-sm">
            Guide profile
          </Link>
        </div>
      </div>
    )
  }

  const approved = profile.verification_status === 'approved'
  const guideId = profile.id
  const cells = buildMonthGrid(month)
  const monthKeys = cells.flatMap((cell) => (cell ? [cell.key] : []))
  const availableCount = monthKeys.filter((key) => rows[key]?.status === 'available').length
  const unavailableCount = monthKeys.filter((key) => rows[key]?.status === 'unavailable').length
  const unsetCount = monthKeys.length - availableCount - unavailableCount
  const selected = selectedKey ? rows[selectedKey] : undefined

  function goMonth(delta: number) {
    setSelectedKey(null)
    setNote('')
    setMonth((current) => addMonths(current, delta))
  }

  function selectDate(key: string) {
    setSelectedKey(key)
    setNote(rows[key]?.note ?? '')
  }

  async function saveStatus(status: GuideAvailabilityStatus) {
    if (!selectedKey) return

    setSavingDate(true)
    setMonthError('')
    const result = await saveGuideAvailability(guideId, selectedKey, status, note)
    setSavingDate(false)

    if (result.error || !result.data) {
      setMonthError(result.error ?? 'Could not save this date.')
      return
    }

    setRows((current) => ({ ...current, [selectedKey]: result.data }))
    notify(`Marked ${formatDateKey(selectedKey)} as ${status}.`)
  }

  async function clearDate() {
    if (!selectedKey) return

    setSavingDate(true)
    setMonthError('')
    const result = await clearGuideAvailability(guideId, selectedKey)
    setSavingDate(false)

    if (result.error) {
      setMonthError(result.error)
      return
    }

    setRows((current) => {
      const next = { ...current }
      delete next[selectedKey]
      return next
    })
    setNote('')
    notify('Availability cleared.')
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Availability</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Open the <span className="serif-accent text-accent">right days.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Mark dates you can guide. Travellers only see future availability, and you can change
            any date later.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex w-fit rounded-full px-3 py-1.5 text-2xs font-bold tracking-[0.12em] uppercase ${verificationTone(profile.verification_status)}`}
          >
            {verificationLabel(profile.verification_status)}
          </span>
          {approved ? (
            <Link to={`/guides/${guideId}`} className="btn btn-light btn-sm w-fit">
              View public profile
            </Link>
          ) : null}
        </div>
      </div>

      {!approved ? (
        <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-line bg-surface px-4 py-3.5 text-[12px] leading-relaxed text-muted shadow-card sm:flex-row sm:items-center sm:justify-between">
          <span>
            Availability is saved now, but it only becomes public after your guide profile is
            approved.
          </span>
          <Link to="/guide/verification" className="btn btn-light btn-sm shrink-0">
            Verification
          </Link>
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <SummaryStat label="Available" value={String(availableCount)} tone="lime" />
        <SummaryStat label="Unavailable" value={String(unavailableCount)} tone="clay" />
        <SummaryStat label="Not set" value={String(unsetCount)} tone="muted" />
      </div>

      {monthError ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {monthError}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoadingMonth(true)
              setReloadKey((value) => value + 1)
            }}
            className="font-bold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
        <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">
                {monthLabel(month)}
              </h2>
              <p className="mt-1 text-[11px] text-muted">
                Click a date to mark it available or unavailable.
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => goMonth(-1)}
                aria-label="Previous month"
                className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-muted transition hover:border-pine/25 hover:text-ink"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => goMonth(1)}
                aria-label="Next month"
                className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-muted transition hover:border-pine/25 hover:text-ink"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="py-1 text-center text-2xs font-bold tracking-[0.1em] text-muted uppercase"
              >
                {day}
              </span>
            ))}
            {cells.map((cell, index) => {
              if (!cell) return <span key={`empty-${index}`} aria-hidden="true" />

              const status = rows[cell.key]?.status
              const past = isPastDateKey(cell.key)
              const isToday = cell.key === todayKey()
              const isSelected = cell.key === selectedKey

              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={past}
                  onClick={() => selectDate(cell.key)}
                  aria-label={`${formatDateKey(cell.key)}${
                    status ? `, ${status}` : ', not set'
                  }`}
                  className={`relative grid aspect-square place-items-center rounded-xl border text-[11px] font-bold transition ${
                    past
                      ? 'cursor-not-allowed border-line/50 bg-canvas/30 text-muted/40'
                      : status === 'available'
                        ? 'border-pine/25 bg-lime-soft text-brand hover:border-pine/45'
                        : status === 'unavailable'
                          ? 'border-clay/20 bg-clay/10 text-clay hover:border-clay/40'
                          : 'border-line bg-surface text-ink hover:border-pine/25 hover:bg-canvas/50'
                  } ${isSelected ? 'ring-2 ring-pine/35 ring-offset-1' : ''}`}
                >
                  {cell.day}
                  {isToday ? (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-pine" />
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-2xs font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-lime-soft ring-1 ring-pine/20" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-clay/10 ring-1 ring-clay/20" />
              Unavailable
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-surface ring-1 ring-line" />
              Not set
            </span>
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
            {selectedKey ? (
              <>
                <span className="eyebrow text-accent">Selected date</span>
                <h2 className="mt-2 text-[20px] leading-tight font-extrabold tracking-[-0.04em]">
                  {formatDateKey(selectedKey)}
                </h2>
                <p className="mt-1 text-[11.5px] text-muted">
                  Current status:{' '}
                  <span className="font-bold text-ink">
                    {selected?.status === 'available'
                      ? 'Available'
                      : selected?.status === 'unavailable'
                        ? 'Unavailable'
                        : 'Not set'}
                  </span>
                </p>

                <label htmlFor="availability-note" className="field-label mt-4">
                  Optional note
                </label>
                <div className="field-shell">
                  <input
                    id="availability-note"
                    type="text"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Morning only, festival day…"
                    className="field-control"
                  />
                </div>
                <p className="mt-1 text-[10px] text-muted">Saved when you choose a status.</p>

                <div className="mt-4 grid gap-2">
                  <button
                    type="button"
                    onClick={() => void saveStatus('available')}
                    disabled={savingDate}
                    className="btn btn-dark btn-sm justify-center disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {savingDate ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Mark available
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveStatus('unavailable')}
                    disabled={savingDate}
                    className="btn btn-light btn-sm justify-center text-clay disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark unavailable
                  </button>
                  <button
                    type="button"
                    onClick={() => void clearDate()}
                    disabled={savingDate || !selected}
                    className="btn btn-light btn-sm justify-center disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Clear this date
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-lime-soft text-brand">
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-3 text-[17px] font-extrabold tracking-[-0.035em]">
                  Pick a date.
                </h2>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                  Select a day in the calendar to mark it available, unavailable, or clear it.
                </p>
              </>
            )}
          </section>

          <section className="rounded-[1.5rem] bg-forest p-5 text-cream shadow-soft sm:p-6">
            <span className="eyebrow text-lime">How this works</span>
            <ul className="mt-4 space-y-2.5 text-[12px] leading-relaxed text-cream/75">
              <li>Only today and future dates are shown publicly.</li>
              <li>Unmarked dates are not promises of availability.</li>
              <li>Bookings will respect the dates you mark unavailable.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'lime' | 'clay' | 'muted'
}) {
  const dot =
    tone === 'lime' ? 'bg-lime' : tone === 'clay' ? 'bg-clay' : 'bg-muted/40'

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <div>
        <p className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">{label}</p>
        <p className="mt-1 text-[14px] leading-none font-extrabold tracking-[-0.03em]">{value}</p>
      </div>
    </div>
  )
}
