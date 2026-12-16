import { ArrowUpRight, Bookmark, CalendarDays, Compass, MapPin, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DestinationTile } from '../components/destinations/DestinationTile'
import { Reveal } from '../components/ui/Reveal'
import { useAuth } from '../context/auth'
import { resolve, statusText, useLanguage } from '../context/language'
import type { Lang } from '../context/language'
import { useSavedDestinations } from '../context/saved-destinations'
import { useDestinations } from '../hooks/useDestinations'
import { usePageMeta } from '../hooks/usePageMeta'
import { supabase } from '../lib/supabase'

type TripRow = {
  id: string
  title: string
  status: string
  start_date: string | null
  end_date: string | null
  travellers: number
  budget: number | null
  destinations: { name: string; slug: string } | { name: string; slug: string }[] | null
}

function destinationName(trip: TripRow, lang: Lang) {
  if (Array.isArray(trip.destinations)) {
    return trip.destinations[0]?.name ?? resolve('trip.destinationNotSet', lang)
  }
  return trip.destinations?.name ?? resolve('trip.destinationNotSet', lang)
}

const statusStyles: Record<string, string> = {
  draft: 'bg-canvas text-muted ring-line',
  planned: 'bg-lime-soft text-brand ring-lime/40',
  completed: 'bg-forest text-cream ring-forest',
  cancelled: 'bg-clay/10 text-clay ring-clay/20',
}

export function SavedTrips() {
  const { lang, t } = useLanguage()
  usePageMeta({ title: t('nav.savedTrips'), noindex: true })

  const { user } = useAuth()
  const { savedIds } = useSavedDestinations()
  const { data: destinations, loading: destinationsLoading } = useDestinations()
  const [trips, setTrips] = useState<TripRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const savedDestinations = destinations.filter((destination) =>
    savedIds.includes(destination.dbId),
  )

  useEffect(() => {
    if (!user) return
    const userId = user.id
    let active = true

    async function load() {
      const { data, error: loadError } = await supabase
        .from('trips')
        .select(
          'id, title, status, start_date, end_date, travellers, budget, destinations(name, slug)',
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (!active) return

      if (loadError) {
        setError(t('saved.loadError'))
        setLoading(false)
        return
      }

      setTrips((data ?? []) as unknown as TripRow[])
      setLoading(false)
    }

    void load()

    return () => {
      active = false
    }
  }, [user, t])

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                  aria-hidden="true"
                />
                {t('nav.savedTrips')}
              </span>
              <h1 className="mt-4 text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
                {t('saved.titleStart')} <span className="serif-accent text-accent">{t('saved.titleAccent')}</span>
              </h1>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
                {t('saved.intro')}
              </p>
            </div>
            <Link to="/plan-trip" className="btn btn-dark btn-sm w-fit">
              {t('nav.planTrip')}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        {loading ? (
          <div className="mt-10 flex items-center gap-3 text-[10px] font-bold tracking-[0.18em] text-muted uppercase">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-pine"
              aria-hidden="true"
            />
            {t('saved.loading')}
          </div>
        ) : error ? (
          <div className="mt-10 max-w-2xl rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] leading-relaxed text-clay">
            {error}
          </div>
        ) : trips.length === 0 ? (
          <div className="mt-10 rounded-[1.75rem] border border-dashed border-line bg-surface p-8 text-center shadow-card sm:p-12">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lime-soft text-brand">
              <Bookmark className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-[20px] font-extrabold tracking-[-0.03em]">
              {t('saved.emptyTitle')}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {t('saved.emptyBody')}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/plan-trip" className="btn btn-dark btn-sm">
                {t('saved.openPlanner')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link to="/destinations" className="btn btn-light btn-sm">
                {t('hero.browseDestinations')}
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <Link
                key={trip.id}
                to={`/trip/${trip.id}`}
                className="group rounded-[1.5rem] border border-line bg-surface p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.12em] uppercase ring-1 ${
                      statusStyles[trip.status] ?? statusStyles.draft
                    }`}
                  >
                    {statusText(trip.status, lang)}
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-muted transition group-hover:text-accent"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="mt-4 text-[16px] font-extrabold tracking-[-0.03em]">{trip.title}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{destinationName(trip, lang)}</span>
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-[11px] text-muted">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {trip.start_date
                      ? new Date(`${trip.start_date}T00:00:00`).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : t('trip.datesNotSet')}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {trip.travellers}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {savedIds.length > 0 ? (
          <div className="mt-14">
            <Reveal>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                      aria-hidden="true"
                    />
                    {t('saved.savedDestinations')}
                  </span>
                  <h2 className="mt-2 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-extrabold tracking-[-0.04em]">
                    {t('saved.placesTitle')}
                  </h2>
                </div>
                <Link to="/destinations" className="btn btn-light btn-sm w-fit">
                  {t('hero.browseDestinations')}
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>

            {destinationsLoading ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }, (_, index) => (
                  <div
                    key={index}
                    className="h-[340px] animate-pulse rounded-[1.5rem] border border-line bg-surface"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : savedDestinations.length > 0 ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedDestinations.map((destination) => (
                  <DestinationTile key={destination.id} destination={destination} />
                ))}
              </div>
            ) : (
              <p className="mt-5 rounded-2xl border border-line bg-surface px-4 py-3.5 text-[12.5px] leading-relaxed text-muted">
                {t('saved.matchError')}
              </p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  )
}
