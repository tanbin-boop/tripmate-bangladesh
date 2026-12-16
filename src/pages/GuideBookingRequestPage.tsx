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
import { usePageMeta } from '../hooks/usePageMeta'
import {
  bookingTotal,
  createBookingRequest,
  fetchBookableTrips,
  formatBookingDateRange,
  validateBookingRequest,
} from '../lib/bookings'
import type { BookableTrip } from '../lib/bookings'
import { formatDateKey, todayKey } from '../lib/calendar'
import { fetchPublicGuide } from '../lib/guideDirectory'
import type { PublicGuide } from '../lib/guideDirectory'
import {
  fetchPublicGuideServices,
  formatBdt,
  pricingTypeLabel,
} from '../lib/guideServices'
import type { GuideService } from '../lib/guideServices'

export function GuideBookingRequestPage() {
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
  const [submitting, setSubmitting] = useState(false)

  usePageMeta({
    title: guide ? `Request ${guide.display_name}` : 'Request a guide',
    description: 'Send a booking request to a verified local guide in Bangladesh.',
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

  function changeService(id: string) {
    setSelectedServiceId(id)
    const service = services.find((item) => item.id === id)
    if (service) {
      setTravellers((current) =>
        Math.min(Math.max(current, service.min_people), service.max_people),
      )
    }
  }

  function changeStartDate(value: string) {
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
      setFormError(validationError)
      return
    }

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

    notify('Booking request sent. The guide will respond soon.')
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
              Could not load this guide.
            </h1>
            <p className="mt-2 text-[13px] text-muted">{error}</p>
            <Link to="/guides" className="btn btn-dark btn-sm mt-5">
              Browse guides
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
              This guide is not available.
            </h1>
            <p className="mt-2 text-[13px] text-muted">
              The profile may still be under review or no longer accepting requests.
            </p>
            <Link to="/guides" className="btn btn-dark btn-sm mt-5">
              Browse guides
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
            Back to profile
          </Link>
          <div className="mt-5 rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <CalendarDays className="h-6 w-6 text-accent" aria-hidden="true" />
            <h1 className="mt-3 text-[24px] font-extrabold tracking-[-0.04em]">
              No services listed yet.
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              {guide.display_name} has not published a bookable service. You can still view the
              profile and check back later.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to={`/guides/${guide.id}`} className="btn btn-dark btn-sm">
                View profile
              </Link>
              <Link to="/guides" className="btn btn-light btn-sm">
                All guides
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
          Back to {guide.display_name}
        </Link>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow text-accent">Booking request</span>
            <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
              Plan a day with <span className="serif-accent text-accent">{guide.display_name}.</span>
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted">
              Share your dates and group size. The guide accepts or declines before anything is
              confirmed.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-lime-soft px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] text-brand uppercase">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified guide
          </span>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          <form
            onSubmit={handleSubmit}
            className="rounded-[1.75rem] border border-line bg-surface p-5 shadow-card sm:p-7"
          >
            <div className="grid gap-4">
              <label className="block">
                <span className="field-label">Service</span>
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
                <span className="field-label">Add to a saved trip (optional)</span>
                <div className="field-shell mt-1.5">
                  <select
                    value={selectedTripId}
                    onChange={(event) => changeTrip(event.target.value)}
                    className="field-control"
                  >
                    <option value="">No saved trip</option>
                    {trips.map((trip) => (
                      <option key={trip.id} value={trip.id}>
                        {trip.title}
                        {trip.start_date ? ` — ${formatDateKey(trip.start_date)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="mt-1.5 block text-[10px] text-muted">
                  When the guide accepts, the price is added to that trip’s budget automatically.
                </span>
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Start date</span>
                  <input
                    type="date"
                    value={startDate}
                    min={todayKey()}
                    onChange={(event) => changeStartDate(event.target.value)}
                    className="field-control mt-1.5"
                    required
                  />
                </label>
                <label className="block">
                  <span className="field-label">End date</span>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || todayKey()}
                    onChange={(event) => setEndDate(event.target.value)}
                    className="field-control mt-1.5"
                    required
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Start time (optional)</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    className="field-control mt-1.5"
                  />
                </label>
                <label className="block">
                  <span className="field-label">Travellers</span>
                  <input
                    type="number"
                    value={travellers}
                    min={selectedService?.min_people ?? 1}
                    max={selectedService?.max_people ?? 1}
                    onChange={(event) => setTravellers(Number(event.target.value))}
                    className="field-control mt-1.5"
                    required
                  />
                  {selectedService ? (
                    <span className="mt-1.5 block text-[10px] text-muted">
                      This service accepts {selectedService.min_people}–
                      {selectedService.max_people} travellers.
                    </span>
                  ) : null}
                </label>
              </div>

              <label className="block">
                <span className="field-label">What would you like to do?</span>
                <textarea
                  value={conditions}
                  onChange={(event) => setConditions(event.target.value)}
                  rows={5}
                  maxLength={1200}
                  placeholder="Tell the guide about your interests, pickup point, children, or anything they should know."
                  className="field-control mt-1.5 resize-y"
                />
                <span className="mt-1.5 block text-right text-[10px] text-muted">
                  {conditions.length}/1200
                </span>
              </label>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-2xl bg-clay/10 px-4 py-3 text-[12px] leading-relaxed text-clay"
                >
                  {formError}
                </p>
              ) : null}

              <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10.5px] leading-relaxed text-muted">
                  Sending a request is free. The guide responds before the booking is confirmed.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-dark btn-sm shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Sending request…' : 'Send request'}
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
                  Your request
                </p>
                <dl className="mt-3 grid gap-2.5 text-[11.5px]">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">Service</dt>
                    <dd className="text-right font-bold">
                      {selectedService?.title ?? 'Choose a service'}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">Pricing</dt>
                    <dd className="text-right font-bold">
                      {selectedService
                        ? pricingTypeLabel(selectedService.pricing_type)
                        : '—'}
                    </dd>
                  </div>
                  {selectedTripId ? (
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-muted">Trip</dt>
                      <dd className="max-w-[10rem] text-right font-bold">
                        {trips.find((trip) => trip.id === selectedTripId)?.title ?? 'Saved trip'}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">Dates</dt>
                    <dd className="text-right font-bold">
                      {startDate && endDate
                        ? formatBookingDateRange(startDate, endDate)
                        : 'Not chosen'}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">Time</dt>
                    <dd className="text-right font-bold">
                      {startTime ? startTime : 'Flexible'}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">Travellers</dt>
                    <dd className="inline-flex items-center gap-1 text-right font-bold">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {travellers}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 rounded-2xl bg-forest p-4 text-cream">
                <p className="text-2xs font-bold tracking-[0.12em] text-cream/75 uppercase">
                  Estimated total
                </p>
                <p className="mt-1 text-[24px] leading-none font-extrabold tracking-[-0.04em] text-lime">
                  {total === null ? '—' : formatBdt(total)}
                </p>
                <p className="mt-2 text-[10px] leading-relaxed text-cream/60">
                  BDT. No online payment is taken. The guide confirms details with you.
                </p>
              </div>

              {selectedService?.included.length ? (
                <div className="mt-4">
                  <p className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">
                    Included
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
                What happens next
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                The guide sees your request in their portal and can accept or decline. You will get
                an in-app notification when the status changes.
              </p>
              {startDate ? (
                <p className="mt-3 text-[10px] font-semibold text-brand">
                  Departing {formatDateKey(startDate)}
                </p>
              ) : null}
            </section>
          </aside>
        </div>
      </div>
    </section>
  )
}
