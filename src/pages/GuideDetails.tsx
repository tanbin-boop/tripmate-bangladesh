import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Flag,
  Languages,
  MapPin,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { useAuthModal } from '../context/auth-modal'
import { useToast } from '../components/ui/toast'
import { pinsForSlugs } from '../data/destinationCoords'
import { useDestinations } from '../hooks/useDestinations'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatDateKey } from '../lib/calendar'
import { fetchPublicGuide } from '../lib/guideDirectory'
import type { PublicGuide } from '../lib/guideDirectory'
import { REPORT_REASONS, fetchGuideUserId, submitGuideReport } from '../lib/reports'
import type { ReportReasonCode } from '../lib/reports'
import {
  fetchNextAvailableDate,
  fetchPublicGuideServices,
  formatBdt,
  pricingTypeLabel,
} from '../lib/guideServices'
import type { GuideService } from '../lib/guideServices'
import { fetchGuideReviews, formatReviewDate, summarizeReviews } from '../lib/reviews'
import type { GuideReview } from '../lib/reviews'

const MapCard = lazy(() =>
  import('../components/MapCard').then((m) => ({ default: m.MapCard })),
)

export function GuideDetails() {
  const { guideId } = useParams<{ guideId: string }>()
  const { user } = useAuth()
  const { openAuth } = useAuthModal()
  const { notify } = useToast()
  const { data: destinations } = useDestinations()
  const [guide, setGuide] = useState<PublicGuide | null>(null)
  const [services, setServices] = useState<GuideService[]>([])
  const [reviews, setReviews] = useState<GuideReview[]>([])
  const [nextAvailable, setNextAvailable] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [loadedGuideId, setLoadedGuideId] = useState<string | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState<ReportReasonCode>('unsafe_behavior')
  const [reportDetails, setReportDetails] = useState('')
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportError, setReportError] = useState('')
  const [guideOwnerId, setGuideOwnerId] = useState<string | null>(null)

  async function handleReportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!guide || reportSubmitting) return
    setReportError('')

    if (!user) {
      openAuth('signup')
      return
    }

    setReportSubmitting(true)
    try {
      const result = await submitGuideReport(guide.id, reportReason, reportDetails)
      if (result.error) {
        setReportError(result.error)
        return
      }
      setReportOpen(false)
      setReportDetails('')
      notify('Report sent. Our team will review it.')
    } finally {
      setReportSubmitting(false)
    }
  }

  usePageMeta({
    title: guide ? `${guide.display_name} — Local guide` : 'Local guide',
    description:
      guide?.bio?.slice(0, 160) ||
      'Meet a verified local guide in Bangladesh and see where they guide.',
    image: guide?.cover_photo_url ?? guide?.profile_photo_url ?? undefined,
  })

  useEffect(() => {
    if (!guideId) return

    let active = true

    Promise.all([
      fetchPublicGuide(guideId),
      fetchPublicGuideServices(guideId),
      fetchNextAvailableDate(guideId),
      fetchGuideReviews(guideId),
    ]).then(([guideResult, servicesResult, availabilityResult, reviewsResult]) => {
      if (!active) return
      setGuide(guideResult.data)
      setServices(servicesResult.data)
      setNextAvailable(availabilityResult.date)
      setReviews(reviewsResult.data)
      setError(guideResult.error ?? '')
      setLoadedGuideId(guideId)
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [guideId, reloadKey])

  useEffect(() => {
    if (!user || !guideId) return

    let active = true
    fetchGuideUserId(guideId).then((ownerId) => {
      if (active) setGuideOwnerId(ownerId)
    })

    return () => {
      active = false
    }
  }, [user, guideId])

  const isOwnProfile = user !== null && guideOwnerId !== null && guideOwnerId === user.id

  const destinationNames = useMemo(
    () => new Map(destinations.map((item) => [item.id, item.name])),
    [destinations],
  )

  if (loading || (guideId !== undefined && loadedGuideId !== guideId)) {
    return (
      <section className="bg-canvas pt-28 pb-16 md:pt-32 md:pb-24">
        <div className="container-x max-w-5xl">
          <div className="h-[46vh] animate-pulse rounded-[2rem] bg-surface/70" />
          <div className="mt-6 h-40 animate-pulse rounded-[1.5rem] bg-surface/60" />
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
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setLoading(true)
                  setReloadKey((key) => key + 1)
                }}
                className="btn btn-dark btn-sm"
              >
                Try again
              </button>
              <Link to="/guides" className="btn btn-light btn-sm">
                All guides
              </Link>
            </div>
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
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-brand">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-[26px] font-extrabold tracking-[-0.04em]">
              This guide is not listed.
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              The profile may still be under review or no longer available.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to="/guides" className="btn btn-dark btn-sm">
                Browse guides
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link to="/guide/apply" className="btn btn-light btn-sm">
                Become a guide
              </Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  const areaNames = guide.service_areas.map((slug) => ({
    slug,
    name: destinationNames.get(slug) ?? slug,
  }))
  const reviewSummary = summarizeReviews(reviews)
  const guidePins = pinsForSlugs(areaNames)

  return (
    <section className="bg-canvas pt-28 pb-16 md:pt-32 md:pb-24">
      <div className="container-x max-w-5xl">
        <Link
          to="/guides"
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All local guides
        </Link>

        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div
            className={`relative overflow-hidden bg-forest ${
              guide.cover_photo_url ? 'aspect-[16/9] max-h-96' : 'h-32 sm:h-40'
            }`}
          >
            {guide.cover_photo_url ? (
              <img src={guide.cover_photo_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="absolute -top-24 right-6 h-52 w-52 rounded-full border border-white/10"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-10 -bottom-24 h-52 w-52 rounded-full bg-lime/10 blur-3xl"
                />
                <span
                  aria-hidden="true"
                  className="font-serif absolute -bottom-10 left-5 text-[9rem] leading-none text-white/10 italic select-none"
                >
                  {guide.display_name.slice(0, 1).toUpperCase()}
                </span>
              </>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-forest-deep/40 to-transparent"
            />
          </div>

          <div className="px-5 pb-6 sm:px-7 sm:pb-7">
            <div className="relative z-10 -mt-14 sm:-mt-20">
                {guide.profile_photo_url ? (
                  <img
                    src={guide.profile_photo_url}
                    alt={`Portrait of ${guide.display_name}`}
                    className="h-28 w-28 shrink-0 rounded-2xl border-4 border-white object-cover shadow-card sm:h-36 sm:w-36"
                  />
                ) : (
                  <span className="grid h-28 w-28 shrink-0 place-items-center rounded-2xl border-4 border-white bg-lime-soft text-[40px] font-extrabold text-brand shadow-card sm:h-36 sm:w-36">
                    {guide.display_name.slice(0, 1).toUpperCase()}
                  </span>
                )}
            </div>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-soft px-2.5 py-1 text-2xs font-bold tracking-[0.1em] text-brand uppercase">
                    <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                    Approved guide
                  </span>
                  <h1 className="mt-2 text-[clamp(1.9rem,4vw,3rem)] leading-[1.02] font-extrabold tracking-[-0.05em]">
                    {guide.display_name}
                  </h1>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {guide.base_location || 'Bangladesh'}
                  </p>
              </div>

              <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                {guide.starting_price_bdt !== null ? (
                  <p className="text-[11px] font-bold text-accent">
                    From {formatBdt(guide.starting_price_bdt)}
                  </p>
                ) : null}
                <Link
                  to={services.length > 0 ? `/guides/${guide.id}/book` : '/plan-trip'}
                  className="btn btn-dark btn-sm"
                >
                  {services.length > 0 ? 'Request booking' : 'Plan a trip'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <p className="text-[10px] text-muted">
                  {services.length > 0
                    ? 'Free to request. The guide accepts or declines.'
                    : 'Services are not listed yet.'}
                </p>
                {!isOwnProfile ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      openAuth('signup')
                      return
                    }
                    setReportError('')
                    setReportOpen((value) => !value)
                  }}
                  aria-expanded={reportOpen}
                  className="btn btn-light btn-sm mt-1 text-clay"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Report guide
                </button>
                ) : null}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-2 border-t border-line pt-4 min-[360px]:grid-cols-3">
              <Stat
                icon={CalendarDays}
                value={guide.years_experience > 0 ? `${guide.years_experience} yrs` : 'New'}
                label="Experience"
              />
              <Stat icon={Languages} value={String(guide.languages.length)} label="Languages" />
              <Stat icon={MapPin} value={String(areaNames.length)} label="Destinations" />
            </div>
          </div>
        </div>

        {reportOpen ? (
          <section
            className="mt-5 rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6"
            aria-label="Report this guide"
          >
            <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Report this guide</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Tell us what went wrong. Reports go to the TripMate admin team and the guide is
              not notified.
            </p>
            <form onSubmit={handleReportSubmit} className="mt-4 grid gap-4" noValidate>
              <div>
                <label htmlFor="report-reason" className="field-label">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(event) => setReportReason(event.target.value as ReportReasonCode)}
                  className="field-control"
                >
                  {REPORT_REASONS.map((reason) => (
                    <option key={reason.code} value={reason.code}>
                      {reason.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="report-details" className="field-label">
                  Details (optional)
                </label>
                <textarea
                  id="report-details"
                  value={reportDetails}
                  onChange={(event) => setReportDetails(event.target.value)}
                  rows={4}
                  placeholder="What happened? Dates, places, or anything else that helps us review."
                  className="w-full resize-y rounded-2xl border border-line bg-surface px-3.5 py-3 text-[14px] font-medium text-ink outline-none transition hover:border-pine/35 focus:border-pine focus:ring-4 focus:ring-pine/8"
                />
              </div>
              {reportError ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {reportError}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {reportSubmitting ? 'Sending…' : 'Send report'}
                </button>
                <button
                  type="button"
                  disabled={reportSubmitting}
                  onClick={() => setReportOpen(false)}
                  className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        ) : null}

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
          <div className="space-y-4">
            <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <span className="eyebrow text-accent">About</span>
              <p className="mt-3 text-[13.5px] leading-relaxed whitespace-pre-line text-ink/80">
                {guide.bio ||
                  `${guide.display_name} is a local guide based in ${
                    guide.base_location || 'Bangladesh'
                  }, ready to help travellers see the places they know best.`}
              </p>

              {guide.specialties.length > 0 ? (
                <div className="mt-5">
                  <p className="field-label">Specialties</p>
                  <div className="flex flex-wrap gap-2">
                    {guide.specialties.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-lime-soft px-3 py-1.5 text-[10.5px] font-bold text-brand"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="eyebrow text-accent">Services and pricing</span>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                    Prices are set in BDT by the guide.
                  </p>
                </div>
                {guide.starting_price_bdt !== null ? (
                  <span className="rounded-full bg-lime-soft px-3 py-1.5 text-[10px] font-bold text-brand">
                    From {formatBdt(guide.starting_price_bdt)}
                  </span>
                ) : null}
              </div>

              {services.length === 0 ? (
                <p className="mt-4 text-[12px] text-muted">
                  This guide has not listed services yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-3">
                  {services.map((service) => (
                    <article
                      key={service.id}
                      className="rounded-2xl border border-line/80 bg-canvas/35 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-[13.5px] font-extrabold tracking-[-0.02em]">
                            {service.title}
                          </h3>
                          <p className="mt-1 inline-flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                            <span>{pricingTypeLabel(service.pricing_type)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{serviceDuration(service)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3 w-3" aria-hidden="true" />
                              {service.min_people}–{service.max_people} travellers
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[16px] leading-none font-extrabold tracking-[-0.03em]">
                            {formatBdt(service.price_bdt)}
                          </p>
                          <p className="mt-1 text-2xs font-bold tracking-[0.1em] text-muted uppercase">
                            {pricingTypeLabel(service.pricing_type)}
                          </p>
                        </div>
                      </div>

                      {service.description ? (
                        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink/75">
                          {service.description}
                        </p>
                      ) : null}

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <ServiceList title="Included" items={service.included} tone="lime" />
                        <ServiceList
                          title="Not included"
                          items={service.excluded}
                          tone="clay"
                        />
                      </div>

                      <div className="mt-3 flex justify-end">
                        <Link
                          to={`/guides/${guide.id}/book?service=${service.id}`}
                          className="btn btn-light btn-sm"
                        >
                          Request this service
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <p className="mt-4 text-[10px] text-muted">
                Sending a request is free. The guide responds before the booking is confirmed.
              </p>
            </section>

            <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <span className="eyebrow text-accent">Where they guide</span>
              {areaNames.length === 0 ? (
                <p className="mt-3 text-[12px] text-muted">Service areas are not listed yet.</p>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {areaNames.map((area) => (
                    <Link
                      key={area.slug}
                      to={`/destinations/${area.slug}`}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-line/80 bg-canvas/40 px-3.5 py-3 transition hover:border-pine/25 hover:bg-canvas"
                    >
                      <span className="inline-flex items-center gap-2 text-[12px] font-bold">
                        <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        {area.name}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              )}
              {guidePins.length > 0 ? (
                <div className="mt-4">
                  <Suspense
                    fallback={
                      <div className="h-72 animate-pulse rounded-2xl bg-canvas" aria-hidden="true" />
                    }
                  >
                    <MapCard pins={guidePins} label="Map of guiding areas" />
                  </Suspense>
                </div>
              ) : null}
            </section>

            <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="eyebrow text-accent">Reviews</span>
                  <p className="mt-1.5 text-[11.5px] text-muted">
                    {reviewSummary.count === 0
                      ? 'Written only after a completed trip.'
                      : `${reviewSummary.count} completed ${reviewSummary.count === 1 ? 'trip' : 'trips'} reviewed.`}
                  </p>
                </div>
                {reviewSummary.count > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-soft px-3 py-1.5 text-[11px] font-bold text-brand">
                    <Star className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                    {reviewSummary.average.toFixed(1)}
                  </span>
                ) : null}
              </div>

              {reviews.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-line bg-canvas/45 px-4 py-3.5 text-[12px] leading-relaxed text-muted">
                  This guide has not been reviewed yet. Reviews open after a completed booking.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {reviews.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-2xl border border-line/80 bg-canvas/35 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
    <div className="flex min-w-0 flex-col items-start gap-1.5 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-2.5">
                          <span className="grid h-8 w-8 place-items-center rounded-full bg-surface text-[11px] font-extrabold text-accent ring-1 ring-line">
                            {(review.reviewer_name ?? 'Traveller').slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <p className="text-[11.5px] font-bold">
                              {review.reviewer_name ?? 'Traveller'}
                            </p>
                            <p className="text-2xs text-muted">
                              {formatReviewDate(review.created_at)}
                            </p>
                          </div>
                        </div>
                        <ReviewStars rating={review.rating} />
                      </div>
                      {review.comment ? (
                        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink/75">
                          {review.comment}
                        </p>
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">At a glance</h2>
              <dl className="mt-4 grid gap-3">
                <Detail label="Base" value={guide.base_location || 'Bangladesh'} />
                <Detail
                  label="Languages"
                  value={guide.languages.join(', ') || 'Not listed'}
                />
                <Detail
                  label="Experience"
                  value={
                    guide.years_experience > 0
                      ? `${guide.years_experience} ${
                          guide.years_experience === 1 ? 'year' : 'years'
                        }`
                      : 'New guide'
                  }
                />
                <Detail
                  label="Next available"
                  value={nextAvailable ? formatDateKey(nextAvailable) : 'Not listed'}
                />
                <Detail
                  label="Rating"
                  value={
                    reviewSummary.count > 0
                      ? `${reviewSummary.average.toFixed(1)} / 5 (${reviewSummary.count})`
                      : 'No reviews yet'
                  }
                />
                {guide.starting_price_bdt !== null ? (
                  <Detail
                    label="Starting price"
                    value={formatBdt(guide.starting_price_bdt)}
                  />
                ) : null}
              </dl>
              <Link
                to={services.length > 0 ? `/guides/${guide.id}/book` : '/plan-trip'}
                className="btn btn-dark btn-sm mt-5 w-full"
              >
                {services.length > 0 ? 'Request booking' : 'Plan a trip'}
              </Link>
              <p className="mt-2 text-center text-[10px] text-muted">
                {services.length > 0
                  ? 'Free to request. The guide accepts or declines.'
                  : 'Services are not listed yet.'}
              </p>
            </section>

            <section className="rounded-[1.5rem] bg-forest p-5 text-cream shadow-soft">
              <span className="eyebrow text-lime">Why this is safe</span>
              <ul className="mt-4 grid gap-2.5 text-[12px] leading-relaxed text-cream/75">
                {[
                  'Identity reviewed manually',
                  'Profile approved by TripMate',
                  'Public details exclude private documents',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-[1.75rem] border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-[14px] font-extrabold tracking-[-0.03em]">
              Want to guide travellers yourself?
            </p>
            <p className="mt-1 text-[11.5px] text-muted">
              Build a profile and submit it for manual review.
            </p>
          </div>
          <Link to="/guide/apply" className="btn btn-lime btn-sm shrink-0">
            Become a guide
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}

function serviceDuration(service: GuideService) {
  if (service.duration_hours === null) return 'Flexible duration'
  const hours = Number(service.duration_hours)
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`
}

function ServiceList({
  title,
  items,
  tone,
}: {
  title: string
  items: string[]
  tone: 'lime' | 'clay'
}) {
  const Icon = tone === 'lime' ? Check : X

  return (
    <div>
      <p className="text-2xs font-bold tracking-[0.1em] text-muted uppercase">{title}</p>
      {items.length === 0 ? (
        <p className="mt-1 text-[10.5px] text-muted">Not listed</p>
      ) : (
        <ul className="mt-1.5 space-y-1">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-1.5 text-[10.5px] leading-relaxed">
              <Icon
                className={`mt-0.5 h-3 w-3 shrink-0 ${
                  tone === 'lime' ? 'text-accent' : 'text-clay'
                }`}
                aria-hidden="true"
              />
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Stat({
  icon: Icon,
  value,
  label,
}: {
  icon: LucideIcon
  value: string
  label: string
}) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-canvas text-accent">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] leading-none font-extrabold tracking-[-0.03em]">{value}</p>
        <p className="mt-1 text-2xs font-bold tracking-[0.06em] text-muted uppercase min-[480px]:tracking-[0.1em]">{label}</p>
      </div>
    </div>
  )
}

function ReviewStars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`h-3 w-3 ${value <= rating ? 'text-gold' : 'text-line'}`}
          fill={value <= rating ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">{label}</dt>
      <dd className="mt-1 text-[12.5px] leading-relaxed font-medium">{value}</dd>
    </div>
  )
}
