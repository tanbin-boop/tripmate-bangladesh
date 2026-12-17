import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ListChecks,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { destinationNames, findDestination, origins } from '../data/destinations'
import { toDateKey } from '../lib/calendar'
import { useLanguage } from '../context/language'
import { fetchRoutePrices, tripSearchLines } from '../lib/prices'
import type { PriceRecord } from '../lib/prices'
import type { TripDraft } from '../lib/trips'

type TripSearchProps = {
  destination: string
  onDestinationChange: (value: string) => void
  onSavePlan: (draft: TripDraft) => Promise<void>
}

type FormErrors = {
  destination?: string
  departure?: string
  returnDate?: string
}

const DAY = 86_400_000

// Local calendar keys only: toISOString() is UTC and lags a day near local midnight.
function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function taka(value: number) {
  return `৳${value.toLocaleString('en-US')}`
}

export function TripSearch({ destination, onDestinationChange, onSavePlan }: TripSearchProps) {
  const { t } = useLanguage()
  const [todayISO] = useState(() => toDateKey(new Date()))
  const [origin, setOrigin] = useState('Dhaka')
  const [departure, setDeparture] = useState(() => toDateKey(addDays(new Date(), 14)))
  const [returnDate, setReturnDate] = useState(() => toDateKey(addDays(new Date(), 16)))
  const [travellers, setTravellers] = useState(2)
  const [errors, setErrors] = useState<FormErrors>({})
  const [result, setResult] = useState<TripDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const [showItinerary, setShowItinerary] = useState(false)
  const [priceRecords, setPriceRecords] = useState<PriceRecord[]>([])

  useEffect(() => {
    let active = true
    void (async () => {
      const slug = findDestination(destination)?.id
      const records = slug ? (await fetchRoutePrices(slug)).data : []
      if (active) setPriceRecords(records)
    })()
    return () => {
      active = false
    }
  }, [destination])
  const [previousDestination, setPreviousDestination] = useState(destination)
  const resultRef = useRef<HTMLDivElement>(null)
  const resultHeadingRef = useRef<HTMLHeadingElement>(null)
  const destinationRef = useRef<HTMLSelectElement>(null)
  const reduceMotion = useReducedMotion()

  if (destination !== previousDestination) {
    setPreviousDestination(destination)
    setResult(null)
    setShowItinerary(false)
  }

  function clearResult() {
    setResult(null)
    setShowItinerary(false)
  }

  async function handleSave() {
    if (!result || saving) return
    setSaving(true)
    try {
      await onSavePlan(result)
    } finally {
      setSaving(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: FormErrors = {}

    if (!destination) {
      nextErrors.destination = t('search.errDestination')
    } else if (destination === origin) {
      nextErrors.destination = t('search.errSameDestination')
    }

    if (!departure) {
      nextErrors.departure = t('search.errDeparture')
    }

    if (!returnDate) {
      nextErrors.returnDate = t('search.errReturn')
    } else if (departure && returnDate < departure) {
      nextErrors.returnDate = t('search.errReturnEarly')
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      clearResult()
      return
    }

    const found = findDestination(destination)
    const nights = Math.max(
      1,
      Math.round(
        (new Date(`${returnDate}T00:00:00`).getTime() -
          new Date(`${departure}T00:00:00`).getTime()) /
          DAY,
      ),
    )
    const { transport, stay, local, total } = tripSearchLines(
      priceRecords,
      { origin, destinationSlug: found?.id ?? '', travellers, nights },
      {
        transportFromDhaka: found?.transportFromDhaka ?? 1200,
        perPersonPerNight: found?.perPersonPerNight ?? 1500,
      },
    )
    const highlights = found?.highlights ?? []
    const itinerary = [
      {
        day: 'Day 1',
        title: `Arrive in ${destination}`,
        detail: 'Settle in, take an easy first walk, and find a local dinner spot.',
      },
      {
        day: 'Day 2',
        title: highlights[0] ?? 'Explore at your own pace',
        detail: highlights[1]
          ? `Pair it with ${highlights[1].toLowerCase()} in the afternoon.`
          : 'Keep the afternoon flexible and follow what looks interesting.',
      },
      {
        day: nights >= 2 ? 'Day 3' : 'Before you leave',
        title: highlights[2] ?? 'One last local stop',
        detail: 'Leave a little buffer time for the journey home.',
      },
    ]

    setResult({
      origin,
      destination,
      destinationSlug: found?.id ?? '',
      departure,
      returnDate,
      nights,
      travellers,
      transport,
      stay,
      local,
      total,
      perPerson: Math.round(total / travellers),
      itinerary,
    })
    setShowItinerary(false)

    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'nearest',
      })
      resultHeadingRef.current?.focus({ preventScroll: true })
    }, 120)
  }

  return (
    <section
      id="search"
      aria-labelledby="trip-search-title"
      className="relative z-30 mx-auto w-full max-w-[1240px] px-5 sm:px-8"
    >
      <div className="relative overflow-hidden rounded-[1.6rem] border border-line bg-surface p-4 shadow-soft sm:rounded-[1.9rem] sm:p-5 lg:p-6">
        <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="eyebrow text-accent">{t('search.eyebrow')}</span>
            <h2
              id="trip-search-title"
              className="mt-1 text-lg font-extrabold tracking-[-0.025em] sm:text-xl"
            >
              {t('search.title')}
            </h2>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-canvas px-3 py-1.5 text-2xs font-bold tracking-[0.13em] text-muted uppercase ring-1 ring-line">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true" />
            {t('search.note')}
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1.1fr_1.1fr_1fr_1fr_0.9fr_auto]"
        >
          <div>
            <div className="field-shell">
              <label htmlFor="trip-origin" className="field-label">
                {t('search.origin')}
              </label>
              <div className="relative flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <select
                  id="trip-origin"
                  value={origin}
                  onChange={(event) => {
                    setOrigin(event.target.value)
                    setErrors((current) => ({ ...current, destination: undefined }))
                    clearResult()
                  }}
                  className="field-control cursor-pointer pr-5"
                >
                  {origins.map((place) => (
                    <option key={place} value={place}>
                      {place}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-0 h-4 w-4 text-muted"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div>
            <div className={`field-shell ${errors.destination ? 'border-clay/60' : ''}`}>
              <label htmlFor="trip-destination" className="field-label">
                {t('search.destination')}
              </label>
              <div className="relative flex items-center gap-2">
                <Navigation className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <select
                  ref={destinationRef}
                  id="trip-destination"
                  value={destination}
                  onChange={(event) => onDestinationChange(event.target.value)}
                  aria-invalid={errors.destination ? true : undefined}
                  aria-describedby={errors.destination ? 'destination-error' : undefined}
                  className="field-control cursor-pointer pr-5"
                >
                  <option value="">{t('search.chooseDestination')}</option>
                  {destinationNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-0 h-4 w-4 text-muted"
                  aria-hidden="true"
                />
              </div>
            </div>
            {errors.destination ? (
              <p id="destination-error" role="alert" className="mt-1.5 text-[11px] font-medium text-clay">
                {errors.destination}
              </p>
            ) : null}
          </div>

          <div>
            <div className={`field-shell ${errors.departure ? 'border-clay/60' : ''}`}>
              <label htmlFor="trip-departure" className="field-label">
                {t('search.departure')}
              </label>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <input
                  id="trip-departure"
                  type="date"
                  value={departure}
                  min={todayISO}
                  onChange={(event) => {
                    const next = event.target.value
                    setDeparture(next)
                    setErrors((current) => ({ ...current, departure: undefined }))
                    if (next && returnDate && returnDate < next) {
                      setReturnDate(toDateKey(addDays(new Date(`${next}T00:00:00`), 2)))
                    }
                    clearResult()
                  }}
                  aria-invalid={errors.departure ? true : undefined}
                  aria-describedby={errors.departure ? 'departure-error' : undefined}
                  className="field-control cursor-pointer [color-scheme:light]"
                />
              </div>
            </div>
            {errors.departure ? (
              <p id="departure-error" role="alert" className="mt-1.5 text-[11px] font-medium text-clay">
                {errors.departure}
              </p>
            ) : null}
          </div>

          <div>
            <div className={`field-shell ${errors.returnDate ? 'border-clay/60' : ''}`}>
              <label htmlFor="trip-return" className="field-label">
                {t('search.return')}
              </label>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <input
                  id="trip-return"
                  type="date"
                  value={returnDate}
                  min={departure || todayISO}
                  onChange={(event) => {
                    setReturnDate(event.target.value)
                    setErrors((current) => ({ ...current, returnDate: undefined }))
                    clearResult()
                  }}
                  aria-invalid={errors.returnDate ? true : undefined}
                  aria-describedby={errors.returnDate ? 'return-error' : undefined}
                  className="field-control cursor-pointer [color-scheme:light]"
                />
              </div>
            </div>
            {errors.returnDate ? (
              <p id="return-error" role="alert" className="mt-1.5 text-[11px] font-medium text-clay">
                {errors.returnDate}
              </p>
            ) : null}
          </div>

          <div>
            <div className="field-shell">
              <span className="field-label">{t('search.travellers')}</span>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span className="text-[15px] font-bold tabular-nums">{travellers}</span>
                  <span className="text-[11px] font-medium text-muted">
                    {t(travellers === 1 ? 'trip.person' : 'trip.people')}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTravellers((count) => Math.max(1, count - 1))
                      clearResult()
                    }}
                    disabled={travellers <= 1}
                    aria-label="Remove one traveller"
                    className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink ring-1 ring-line transition hover:bg-lime-soft disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTravellers((count) => Math.min(12, count + 1))
                      clearResult()
                    }}
                    disabled={travellers >= 12}
                    aria-label="Add one traveller"
                    className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink ring-1 ring-line transition hover:bg-lime-soft disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </span>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-1 xl:col-span-1 xl:self-end">
            <button type="submit" className="btn btn-lime h-[56px] w-full px-6 xl:h-[58px]">
              <Search className="h-4 w-4" aria-hidden="true" />
              {t('search.submit')}
            </button>
          </div>
        </form>

        <AnimatePresence initial={false}>
          {result ? (
            <motion.div
              ref={resultRef}
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: reduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-2xs font-bold tracking-[0.14em] text-accent uppercase ring-1 ring-line">
                    <CheckCircle2 className="h-3 w-3 text-accent" aria-hidden="true" />
                    Sample trip preview
                  </span>
                  <h3
                    ref={resultHeadingRef}
                    tabIndex={-1}
                    className="mt-2.5 text-xl font-extrabold tracking-[-0.03em] outline-none sm:text-2xl"
                  >
                    {result.origin} → {result.destination}
                  </h3>
                  <p className="mt-1 text-[12.5px] font-medium text-muted">
                    {formatDate(result.departure)} – {formatDate(result.returnDate)} ·{' '}
                    {result.nights} {result.nights === 1 ? 'night' : 'nights'} ·{' '}
                    {result.travellers} {result.travellers === 1 ? 'traveller' : 'travellers'}
                  </p>
                </div>
                <div className="shrink-0 rounded-xl bg-surface px-4 py-3 ring-1 ring-line sm:text-right">
                  <span className="text-[10px] font-bold tracking-[0.13em] text-muted uppercase">
                    {t('search.estimatedTotal')}
                  </span>
                  <div className="mt-0.5 text-2xl font-extrabold tracking-[-0.04em] tabular-nums">
                    {taka(result.total)}
                  </div>
                  <span className="text-[10.5px] font-medium text-muted">
                    {taka(result.perPerson)} {t('search.perPerson')}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  { label: t('hero.costTransport'), value: result.transport },
                  { label: t('hero.costStayFood'), value: result.stay },
                  { label: t('search.costLocal'), value: result.local },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-xl bg-surface/70 px-3.5 py-2.5 ring-1 ring-line/70"
                  >
                    <span className="text-[11.5px] font-medium text-muted">{item.label}</span>
                    <span className="text-[13px] font-bold tabular-nums">{taka(item.value)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowItinerary((value) => !value)}
                  aria-expanded={showItinerary}
                  className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-[11.5px] font-bold text-ink ring-1 ring-line transition hover:ring-pine/30"
                >
                  <ListChecks className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {t('search.previewItinerary')}
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-muted transition-transform ${
                      showItinerary ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <span className="text-[10px] font-medium text-muted">
                  Illustrative estimate · no live availability checked
                </span>
              </div>

              <AnimatePresence initial={false}>
                {showItinerary ? (
                  <motion.div
                    initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 grid gap-2 border-t border-line pt-3">
                      {result.itinerary.map((item) => (
                        <div key={item.day} className="flex gap-3 rounded-xl bg-surface/60 p-3">
                          <span className="h-fit shrink-0 rounded-full bg-lime-soft px-2.5 py-1 text-2xs font-bold tracking-[0.1em] text-brand uppercase">
                            {item.day}
                          </span>
                          <div>
                            <p className="text-[12.5px] font-bold">{item.title}</p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                              {item.detail}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="btn btn-dark btn-sm disabled:cursor-wait disabled:opacity-70"
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  {saving ? 'Saving…' : 'Save this plan'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearResult()
                    destinationRef.current?.focus()
                  }}
                  className="btn btn-light btn-sm"
                >
                  Adjust search
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  )
}
