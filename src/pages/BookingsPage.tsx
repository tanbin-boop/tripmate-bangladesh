import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import { bookingStatusText, useLanguage } from '../context/language'
import type { TranslationKey } from '../lib/locales/en'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  bookingStatusTone,
  cancelGuideBooking,
  fetchTravelerBookings,
  formatBookingDateRange,
} from '../lib/bookings'
import type { Booking, BookingStatus } from '../lib/bookings'
import { formatBdt } from '../lib/guideServices'
import { submitGuideReview, validateReview } from '../lib/reviews'

type BookingFilter = 'all' | 'pending' | 'accepted' | 'completed' | 'closed'

const filters: Array<{ value: BookingFilter }> = [
  { value: 'all' },
  { value: 'pending' },
  { value: 'accepted' },
  { value: 'completed' },
  { value: 'closed' },
]

const FILTER_KEYS: Record<BookingFilter, TranslationKey> = {
  all: 'bk.all',
  pending: 'bk.pending',
  accepted: 'bk.accepted',
  completed: 'status.completed',
  closed: 'bk.closed',
}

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

export function BookingsPage() {
  const { lang, t } = useLanguage()
  usePageMeta({ title: t('nav.myBookings'), noindex: true })

  const { user } = useAuth()
  const { notify } = useToast()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [filter, setFilter] = useState<BookingFilter>('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [savingReview, setSavingReview] = useState(false)

  useEffect(() => {
    if (!user) return

    let active = true

    fetchTravelerBookings(user.id).then((result) => {
      if (!active) return
      setBookings(result.data)
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [user, reloadKey])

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

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  function openReview(booking: Booking) {
    setReviewBooking(booking)
    setRating(5)
    setComment('')
    setReviewError('')
  }

  async function handleReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reviewBooking) return

    const validationError = validateReview(rating, comment)
    if (validationError) {
      setReviewError(validationError)
      return
    }

    setSavingReview(true)
    const result = await submitGuideReview(reviewBooking.id, rating, comment)
    setSavingReview(false)

    if (result.error || !result.data) {
      setReviewError(result.error ?? t('bk.reviewSaveError'))
      return
    }

    setBookings((current) =>
      current.map((item) =>
        item.id === reviewBooking.id ? { ...item, review: result.data } : item,
      ),
    )
    notify(t('bk.reviewPublished'))
    setReviewBooking(null)
  }

  async function handleCancel(booking: Booking) {
    if (
      !window.confirm(
        t('bk.cancelConfirm').replace('{name}', booking.guide?.display_name ?? t('bk.thisGuide')),
      )
    ) {
      return
    }

    setBusyId(booking.id)
    const result = await cancelGuideBooking(booking.id)
    setBusyId(null)

    if (result.error || !result.data) {
      setError(result.error ?? t('bk.cancelError'))
      return
    }

    setBookings((current) =>
      current.map((item) => (item.id === booking.id ? result.data! : item)),
    )
    notify(t('bk.cancelledToast'))
  }

  return (
    <section className="bg-canvas pt-28 pb-20 md:pt-32 md:pb-28">
      <div className="container-x max-w-5xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow text-accent">{t('bk.eyebrow')}</span>
            <h1 className="mt-3 text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
              {t('bk.titleStart')} <span className="serif-accent text-accent">{t('bk.titleAccent')}</span>
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted">
              {t('bk.intro')}
            </p>
          </div>
          <Link to="/guides" className="btn btn-dark btn-sm w-fit">
            {t('trip.findGuide')}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
          <Stat
            label={t('bk.pending')}
            value={counts.pending}
            icon={Clock}
            tone="bg-warning-soft text-warning"
          />
          <Stat
            label={t('bk.accepted')}
            value={counts.accepted + counts.confirmed}
            icon={CheckCircle2}
            tone="bg-lime-soft text-brand"
          />
          <Stat
            label={t('status.completed')}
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
              {t(FILTER_KEYS[item.value])}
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
              {t('trip.tryAgain')}
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-5 space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-44 animate-pulse rounded-[1.5rem] bg-surface/70" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="mt-5 rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-brand">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-[22px] font-extrabold tracking-[-0.04em]">
              {t('bk.emptyTitle')}
            </h2>
            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {t('bk.emptyBody')}
            </p>
            <Link to="/guides" className="btn btn-dark btn-sm mt-5">
              {t('bk.browseGuides')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-line bg-surface px-4 py-6 text-center text-[12.5px] text-muted shadow-card">
            {t('bk.noInFilter')}
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {visible.map((booking) => (
              <article
                key={booking.id}
                className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {booking.guide?.profile_photo_url ? (
                      <img
                        src={booking.guide.profile_photo_url}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-lime-soft text-[16px] font-extrabold text-brand">
                        {(booking.guide?.display_name ?? booking.traveler_name ?? 'G')
                          .slice(0, 1)
                          .toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <Link
                        to={`/guides/${booking.guide_id}`}
                        className="truncate text-[14px] font-extrabold tracking-[-0.02em] transition hover:text-accent"
                      >
                        {booking.guide?.display_name ?? t('bk.guideFallback')}
                      </Link>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] text-muted">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {booking.guide?.base_location || 'Bangladesh'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-3 py-1.5 text-2xs font-bold tracking-[0.12em] uppercase ${bookingStatusTone(booking.status)}`}
                  >
                    {bookingStatusText(booking.status, lang)}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Fact
                    icon={CalendarDays}
                    label={t('trip.dates')}
                    value={formatBookingDateRange(booking.start_date, booking.end_date)}
                  />
                  <Fact
                    icon={Clock}
                    label={t('bk.startTime')}
                    value={booking.start_time ? booking.start_time.slice(0, 5) : t('bk.flexible')}
                  />
                  <Fact
                    icon={Users}
                    label={t('trip.travellers')}
                    value={String(booking.travellers)}
                  />
                  <Fact
                    icon={Wallet}
                    label={t('bk.agreedPrice')}
                    value={formatBdt(booking.agreed_price_bdt)}
                  />
                </div>

                <div className="mt-4 rounded-2xl bg-canvas/55 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">
                      {booking.service?.title ?? booking.service_title ?? t('trip.guideService')}
                    </p>
                    {booking.trip ? (
                      <Link
                        to={`/trip/${booking.trip.id}`}
                        className="text-[10px] font-bold text-accent underline underline-offset-2"
                      >
                        {booking.trip.title}
                      </Link>
                    ) : null}
                  </div>
                  {booking.conditions ? (
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/75">
                      {booking.conditions}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11.5px] text-muted">
                      {t('bk.noExtraNotes')}
                    </p>
                  )}
                </div>

                {booking.guide_response ? (
                  <p className="mt-3 rounded-2xl border border-pine/15 bg-lime-soft/50 px-4 py-3 text-[11.5px] leading-relaxed text-brand">
                    <span className="font-bold">{t('bk.guideNote')}</span> {booking.guide_response}
                  </p>
                ) : null}

                {booking.review ? (
                  <div className="mt-3 rounded-2xl border border-line bg-surface px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Stars rating={booking.review.rating} />
                      <span className="text-[10px] font-bold text-muted">
                        {t('bk.yourReview')}
                      </span>
                    </div>
                    {booking.review.comment ? (
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/75">
                        {booking.review.comment}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[10px] text-muted">
                    {t('bk.requestedOn')}{' '}
                    {new Date(booking.created_at).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['pending', 'accepted', 'confirmed'].includes(booking.status) ? (
                      <button
                        type="button"
                        onClick={() => handleCancel(booking)}
                        disabled={busyId === booking.id}
                        className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busyId === booking.id ? t('bk.cancelling') : t('bk.cancelRequest')}
                      </button>
                    ) : null}
                    {['rejected', 'cancelled'].includes(booking.status) ? (
                      <Link to="/guides" className="btn btn-light btn-sm">
                        {t('bk.findAnotherGuide')}
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                    {booking.status === 'completed' && !booking.review ? (
                      <button
                        type="button"
                        onClick={() => openReview(booking)}
                        className="btn btn-dark btn-sm"
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('bk.leaveReview')}
                      </button>
                    ) : null}
                    <Link to={`/guides/${booking.guide_id}`} className="btn btn-dark btn-sm">
                      {t('bk.viewGuide')}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={reviewBooking !== null}
        onClose={() => {
          if (!savingReview) setReviewBooking(null)
        }}
        title={t('bk.reviewTitle')}
        description={
          reviewBooking?.guide?.display_name
            ? t('bk.reviewWith').replace('{name}', reviewBooking.guide.display_name)
            : t('bk.reviewGeneric')
        }
      >
        <form onSubmit={handleReview}>
          <div>
            <span className="field-label">{t('bk.rating')}</span>
            <div className="mt-2 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`${value} ${t(value === 1 ? 'bk.star' : 'bk.stars')}`}
                  aria-pressed={rating === value}
                  className={`grid h-10 w-10 place-items-center rounded-xl border transition ${
                    value <= rating
                      ? 'border-lime bg-lime-soft text-brand'
                      : 'border-line bg-surface text-muted hover:border-pine/30'
                  }`}
                >
                  <Star
                    className="h-4 w-4"
                    fill={value <= rating ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>

          <label className="mt-4 block">
            <span className="field-label">{t('bk.commentOptional')}</span>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={4}
              maxLength={1200}
              placeholder={t('bk.commentPlaceholder')}
              className="field-control mt-1.5 resize-y"
            />
          </label>

          {reviewError ? (
            <p role="alert" className="mt-3 rounded-xl bg-clay/10 px-3 py-2 text-[12px] text-clay">
              {reviewError}
            </p>
          ) : null}

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setReviewBooking(null)}
              disabled={savingReview}
              className="btn btn-light btn-sm"
            >
              {t('trip.cancel')}
            </button>
            <button
              type="submit"
              disabled={savingReview}
              className="btn btn-dark btn-sm disabled:opacity-60"
            >
              {savingReview ? t('bk.publishing') : t('bk.publishReview')}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  )
}

function Stars({ rating }: { rating: number }) {
  const { t } = useLanguage()
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} ${t('bk.outOfStars')}`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`h-3.5 w-3.5 ${value <= rating ? 'text-gold' : 'text-line'}`}
          fill={value <= rating ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

function Stat({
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
