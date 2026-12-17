import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import { pricingText, useLanguage } from '../context/language'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  bookingTotal,
  createBookingRequest,
  fetchBookableTrips,
  formatBookingDateRange,
  validateBookingRequest,
} from '../lib/bookings'
import type { BookableTrip, BookingValidationIssue } from '../lib/bookings'
import { formatDateKey, todayKey } from '../lib/calendar'
import { fetchPublicGuide } from '../lib/guideDirectory'
import type { PublicGuide } from '../lib/guideDirectory'
import { fetchPublicGuideServices, formatBdt } from '../lib/guideServices'
import type { GuideService } from '../lib/guideServices'

export function GuideBookingRequestPage() {
  const { lang, t } = useLanguage()
  const { guideId } = useParams<{ guideId: string }>()
  const [searchParams] = useSearchParams()
  const preselectedService = searchParams.get('service')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notify } = useToast()

  const [guide, setGuide] = useState<PublicGuide | null>(null)
  const [services, setServices] = useState<GuideService[]>([])
  const [trips, setTrips] = useState<BookableTrip[]>([])
  const [selectedTripId, setSelectedTripId] = useState('')
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [travellers, setTravellers] = useState(1)
  const [conditions, setConditions] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [validationIssue, setValidationIssue] = useState<BookingValidationIssue | null>(null)
  const [submitting, setSubmitting] = useState(false)

  usePageMeta({
    title: guide ? t('req.metaTitleTpl').replace('{name}', guide.display_name) : t('req.metaTitleTpl').replace('{name}', t('trip.localGuide')),
    description: t('req.metaDesc'),
    noindex: true,
  })

  useEffect(() => {
    if (!user) return

    let active = true

    fetchBookableTrips(user.id).then((result) => {
      if (!active) return
      setTrips(result.data)
    })

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    if (!guideId) return

    let active = true

    Promise.all([fetchPublicGuide(guideId), fetchPublicGuideServices(guideId)]).then(
      ([guideResult, servicesResult]) => {
        if (!active) return

        setGuide(guideResult.data)
        setServices(servicesResult.data)
        setError(guideResult.error ?? servicesResult.error ?? '')

        const chosen =
          servicesResult.data.find((service) => service.id === preselectedService) ??
          servicesResult.data[0] ??
          null

        if (chosen) {
          setSelectedServiceId(chosen.id)
          setTravellers(Math.max(1, chosen.min_people))
        }

        setLoading(false)
      },
    )

    return () => {
      active = false
    }
  }, [guideId, preselectedService])

  const selectedService =
    services.find((service) => service.id === selectedServiceId) ?? null
  const total = selectedService ? bookingTotal(selectedService, travellers) : null

  function messageFor(issue: BookingValidationIssue): string {
    switch (issue.code) {
      case 'travellersMin':
        return t('req.errTravellersMinTpl').replace('{min}', String(issue.min))
      case 'travellersMax':
        return t('req.errTravellersMaxTpl').replace('{max}', String(issue.max))
      case 'service':
        return t('req.errService')
      case 'dates':
        return t('req.errDates')
      case 'startPast':
        return t('req.errStartPast')
      case 'endBeforeStart':
        return t('req.errEndBeforeStart')
      case 'travellersWhole':
        return t('req.errTravellersWhole')
      case 'travellersMinOne':
        return t('req.errTravellersMinOne')
    }
  }

  function clearValidation() {
    setFormError('')
    setValidationIssue(null)
  }

  function changeService(id: string) {
    clearValidation()
    setSelectedServiceId(id)
    const service = services.find((item) => item.id === id)
    if (service) {
      setTravellers((current) =>
        Math.min(Math.max(current, service.min_people), service.max_people),
      )
    }
  }

  function changeStartDate(value: string) {
    clearValidation()
    setStartDate(value)
    if (value && (!endDate || endDate < value)) setEndDate(value)
  }

  function changeTrip(id: string) {
    setSelectedTripId(id)
    const trip = trips.find((item) => item.id === id)
    if (!trip?.start_date || trip.start_date < todayKey()) return
    setStartDate(trip.start_date)
    setEndDate(trip.end_date ?? trip.start_date)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    const validationError = validateBookingRequest({
      service: selectedService,
      startDate,
      endDate,
      travellers,
    })

    if (validationError) {
      setValidationIssue(validationError)
      setFormError(messageFor(validationError))
      return
    }
    setValidationIssue(null)

    if (!guideId || !selectedService) return

    setSubmitting(true)
    const result = await createBookingRequest({
      guideId,
      serviceId: selectedService.id,
      startDate,
      endDate,
      startTime,
      travellers,
      conditions,
      tripId: selectedTripId || undefined,
    })
    setSubmitting(false)

    if (result.error) {
      setFormError(result.error)
      return
    }

    notify(t('req.sent'))
    navigate('/bookings')
  }

  if (loading) {
    return (
      <section className="bg-canvas pt-28 pb-20 md:pt-32">
        <div className="container-x max-w-4xl">
          <div className="h-10 w-48 animate-pulse rounded-full bg-surface/70" />
          <div className="mt-5 h-80 animate-pulse rounded-[1.75rem] bg-surface/70" />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="bg-canvas pt-28 pb-20 md:pt-32">
        <div className="container-x max-w-2xl">
          <div className="rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <AlertCircle className="h-6 w-6 text-clay" aria-hidden="true" />
            <h1 className="mt-3 text-[24px] font-extrabold tracking-[-0.04em]">
              {t('gd.loadErrorTitle')}
            </h1>
            <p className="mt-2 text-[13px] text-muted">{error}</p>
            <Link to="/guides" className="btn btn-dark btn-sm mt-5">
              {t('bk.browseGuides')}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  if (!guide) {
    return (
      <section className="bg-canvas pt-28 pb-20 md:pt-32">
        <div className="container-x max-w-2xl">
          <div className="rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <BadgeCheck className="h-6 w-6 text-accent" aria-hidden="true" />
            <h1 className="mt-3 text-[24px] font-extrabold tracking-[-0.04em]">
              {t('req.notAvailable')}
            </h1>
            <p className="mt-2 text-[13px] text-muted">
              {t('req.notAvailableBody')}
            </p>
            <Link to="/guides" className="btn btn-dark btn-sm mt-5">
              {t('bk.browseGuides')}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  if (services.length === 0) {
    return (
      <section className="bg-canvas pt-28 pb-20 md:pt-32">
        <div className="container-x max-w-2xl">
          <Link
            to={`/guides/${guide.id}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('req.backToProfile')}
          </Link>
          <div className="mt-5 rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <CalendarDays className="h-6 w-6 text-accent" aria-hidden="true" />
            <h1 className="mt-3 text-[24px] font-extrabold tracking-[-0.04em]">
              {t('req.noServices')}
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              {t('req.noServicesBodyTpl').replace('{name}', guide.display_name)}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to={`/guides/${guide.id}`} className="btn btn-dark btn-sm">
                {t('req.viewProfile')}
              </Link>
              <Link to="/guides" className="btn btn-light btn-sm">
                {t('gd.allGuides')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="bg-canvas pt-28 pb-20 md:pt-32 md:pb-28">
      <div className="container-x max-w-4xl">
        <Link
          to={`/guides/${guide.id}`}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('req.backToTpl').replace('{name}', guide.display_name)}
        </Link>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow text-accent">{t('req.eyebrow')}</span>
            <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
              {t('req.titleTpl').split('{name}')[0]}
              <span className="serif-accent text-accent">
                {guide.display_name}
                {lang === 'bn' ? '' : '.'}
              </span>
              {t('req.titleTpl').split('{name}')[1]}
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted">
              {t('req.intro')}
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-lime-soft px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] text-brand uppercase">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t('req.verifiedGuide')}
          </span>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-[1.75rem] border border-line bg-surface p-5 shadow-card sm:p-7"
          >
            <div className="grid gap-4">
              <label className="block">
                <span className="field-label">{t('req.service')}</span>
                <div className="field-shell mt-1.5">
                  <select
                    value={selectedServiceId}
                    onChange={(event) => changeService(event.target.value)}
                    className="field-control"
                    required
                  >
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.title} — {formatBdt(service.price_bdt)}
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              {selectedService?.description ? (
                <p className="rounded-2xl bg-canvas/60 px-4 py-3 text-[11.5px] leading-relaxed text-ink/75">
                  {selectedService.description}
                </p>
              ) : null}

              <label className="block">
                <span className="field-label">{t('req.addToTrip')}</span>
                <div className="field-shell mt-1.5">
                  <select
                    value={selectedTripId}
                    onChange={(event) => changeTrip(event.target.value)}
                    className="field-control"
                  >
                    <option value="">{t('req.noSavedTrip')}</option>
                    {trips.map((trip) => (
                      <option key={trip.id} value={trip.id}>
                        {trip.title}
                        {trip.start_date ? ` — ${formatDateKey(trip.start_date)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="mt-1.5 block text-[10px] text-muted">
                  {t('req.tripHint')}
                </span>
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">{t('trip.startDate')}</span>
                  <input
                    type="date"
                    value={startDate}
                    min={todayKey()}
                    onChange={(event) => changeStartDate(event.target.value)}
                    className="field-control mt-1.5"
                    aria-invalid={
                      validationIssue?.code === 'dates' || validationIssue?.code === 'startPast'
                        ? true
                        : undefined
                    }
                    aria-describedby={validationIssue ? 'booking-form-error' : undefined}
                    required
                  />
                </label>
                <label className="block">
                  <span className="field-label">{t('trip.endDate')}</span>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || todayKey()}
                    onChange={(event) => {
                      clearValidation()
                      setEndDate(event.target.value)
                    }}
                    className="field-control mt-1.5"
                    aria-invalid={
                      validationIssue?.code === 'dates' ||
                      validationIssue?.code === 'endBeforeStart'
                        ? true
                        : undefined
                    }
                    aria-describedby={validationIssue ? 'booking-form-error' : undefined}
                    required
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">{t('req.startTimeOpt')}</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    className="field-control mt-1.5"
                  />
                </label>
                <label className="block">
                  <span className="field-label">{t('trip.travellers')}</span>
                  <input
                    type="number"
                    value={travellers}
                    step={1}
                    min={selectedService?.min_people ?? 1}
                    max={selectedService?.max_people ?? 1}
                    onChange={(event) => {
                      clearValidation()
                      setTravellers(Number(event.target.value))
                    }}
                    className="field-control mt-1.5"
                    aria-invalid={
                      validationIssue?.code.startsWith('travellers') ? true : undefined
                    }
                    aria-describedby={validationIssue ? 'booking-form-error' : undefined}
                    required
                  />
                  {selectedService ? (
                    <span className="mt-1.5 block text-[10px] text-muted">
                      {t('req.serviceAcceptsTpl')
                        .replace('{min}', String(selectedService.min_people))
                        .replace('{max}', String(selectedService.max_people))}
                    </span>
                  ) : null}
                </label>
              </div>

              <label className="block">
                <span className="field-label">{t('req.whatToDo')}</span>
                <textarea
                  value={conditions}
                  onChange={(event) => setConditions(event.target.value)}
                  rows={5}
                  maxLength={1200}
                  placeholder={t('req.conditionsPlaceholder')}
                  className="field-control mt-1.5 resize-y"
                />
                <span className="mt-1.5 block text-right text-[10px] text-muted">
                  {conditions.length}/1200
                </span>
              </label>

              {formError ? (
                <p
                  id="booking-form-error"
                  role="alert"
                  className="rounded-2xl bg-clay/10 px-4 py-3 text-[12px] leading-relaxed text-clay"
                >
                  {formError}
                </p>
              ) : null}

              <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10.5px] leading-relaxed text-muted">
                  {t('gd.requestFreeNote')}
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-dark btn-sm shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? t('req.sending') : t('req.sendRequest')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="flex items-center gap-3">
                {guide.profile_photo_url ? (
                  <img
                    src={guide.profile_photo_url}
                    alt=""
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                ) : (
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-lime-soft text-[16px] font-extrabold text-brand">
                    {guide.display_name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-extrabold">{guide.display_name}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] text-muted">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {guide.base_location || 'Bangladesh'}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <p className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">
                  {t('req.yourRequest')}
                </p>
                <dl className="mt-3 grid gap-2.5 text-[11.5px]">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">{t('req.service')}</dt>
                    <dd className="text-right font-bold">
                      {selectedService?.title ?? t('req.chooseService')}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">{t('req.pricing')}</dt>
                    <dd className="text-right font-bold">
                      {selectedService
                        ? pricingText(selectedService.pricing_type, lang)
                        : '—'}
                    </dd>
                  </div>
                  {selectedTripId ? (
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-muted">{t('req.tripLabel')}</dt>
                      <dd className="max-w-[10rem] text-right font-bold">
                        {trips.find((trip) => trip.id === selectedTripId)?.title ?? t('req.savedTripLabel')}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">{t('trip.dates')}</dt>
                    <dd className="text-right font-bold">
                      {startDate && endDate
                        ? formatBookingDateRange(startDate, endDate)
                        : t('req.notChosen')}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">{t('req.timeLabel')}</dt>
                    <dd className="text-right font-bold">
                      {startTime ? startTime : t('bk.flexible')}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">{t('trip.travellers')}</dt>
                    <dd className="inline-flex items-center gap-1 text-right font-bold">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {travellers}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 rounded-2xl bg-forest p-4 text-cream">
                <p className="text-2xs font-bold tracking-[0.12em] text-cream/75 uppercase">
                  {t('trip.estimatedTotal')}
                </p>
                <p className="mt-1 text-[24px] leading-none font-extrabold tracking-[-0.04em] text-lime">
                  {total === null ? '—' : formatBdt(total)}
                </p>
                <p className="mt-2 text-[10px] leading-relaxed text-cream/60">
                  {t('req.bdtNote')}
                </p>
              </div>

              {selectedService?.included.length ? (
                <div className="mt-4">
                  <p className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">
                    {t('gd.included')}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {selectedService.included.slice(0, 4).map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-1.5 text-[10.5px] leading-relaxed"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-3 w-3 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>

            <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card">
              <p className="inline-flex items-center gap-2 text-[11px] font-bold text-accent">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {t('req.whatsNext')}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {t('req.whatsNextBody')}
              </p>
              {startDate ? (
                <p className="mt-3 text-[10px] font-semibold text-brand">
                  {t('req.departing')} {formatDateKey(startDate)}
                </p>
              ) : null}
            </section>
          </aside>
        </div>
      </div>
    </section>
  )
}
