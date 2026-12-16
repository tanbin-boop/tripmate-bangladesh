import {
  ArrowUpRight,
  BedDouble,
  Bus,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Compass,
  MapPin,
  RefreshCw,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'
import { lazy, Suspense, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SaveDestinationButton } from '../components/destinations/SaveDestinationButton'
import { DestinationTile } from '../components/destinations/DestinationTile'
import { Photo } from '../components/ui/Photo'
import { Reveal } from '../components/ui/Reveal'
import { getDestinationExtras } from '../data/destinationExtras'
import { pinsForSlugs } from '../data/destinationCoords'
import { useLanguage } from '../context/language'
import { useDestinations } from '../hooks/useDestinations'
import { usePageMeta } from '../hooks/usePageMeta'

const MapCard = lazy(() =>
  import('../components/MapCard').then((m) => ({ default: m.MapCard })),
)

function taka(value: number) {
  return `৳${value.toLocaleString('en-US')}`
}

export function DestinationDetails() {
  const { t } = useLanguage()
  const { slug } = useParams()
  const { data, loading, error, reload } = useDestinations()

  const destination = data.find((item) => item.id === slug)

  usePageMeta({
    title: destination ? `${destination.name} — ${destination.location}` : t('dd.metaTitleFallback'),
    description: destination?.description,
    path: `/destinations/${slug ?? ''}`,
    image: destination?.image.replace(/\.webp$/, '.jpg'),
  })

  const related = useMemo(() => {
    if (!destination) return []
    const sameCategory = data.filter(
      (item) => item.id !== destination.id && item.category === destination.category,
    )
    const rest = data.filter(
      (item) => item.id !== destination.id && item.category !== destination.category,
    )
    return [...sameCategory, ...rest].slice(0, 3)
  }, [data, destination])

  if (loading) {
    return (
      <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
        <div className="container-x">
          <div className="h-[320px] animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-2xl border border-line bg-surface"
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
        <div className="container-x">
          <div className="rounded-[1.5rem] border border-clay/20 bg-clay/8 p-8 text-center">
            <h1 className="text-[22px] font-extrabold tracking-[-0.03em]">
              {t('dd.loadErrorTitle')}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">{error}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" onClick={reload} className="btn btn-dark btn-sm">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {t('trip.tryAgain')}
              </button>
              <Link to="/destinations" className="btn btn-light btn-sm">
                {t('dest.metaTitle')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (!destination) {
    return (
      <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
        <div className="container-x">
          <div className="rounded-[1.5rem] border border-dashed border-line bg-surface p-8 text-center shadow-card sm:p-12">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lime-soft text-brand">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-[22px] font-extrabold tracking-[-0.03em]">
              {t('dd.notFoundTitle')}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {t('dd.notFoundBody')}
            </p>
            <Link to="/destinations" className="btn btn-dark btn-sm mt-6">
              {t('hero.browseDestinations')}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const extras = getDestinationExtras(destination.id)
  const stats = [
    { label: t('search.origin'), value: taka(destination.startingFrom), icon: Wallet },
    { label: t('dd.perPersonNight'), value: taka(destination.perPersonPerNight), icon: BedDouble },
    { label: t('dd.transportFromDhaka'), value: taka(destination.transportFromDhaka), icon: Bus },
    { label: t('dd.bestTime'), value: destination.bestTime, icon: CalendarDays },
  ]

  return (
    <>
      <section className="relative overflow-hidden bg-forest pt-24 text-cream">
        <div className="absolute inset-0">
          <Photo
            src={destination.image}
            alt={destination.imageAlt}
            className="h-full w-full object-cover opacity-45"
            width={1600}
            height={1000}
            loading="eager"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest/80 to-forest/45"
          />
        </div>

        <div className="container-x relative pt-8 pb-12 md:pt-12 md:pb-16">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-cream/75">
              <li>
                <Link to="/" className="transition hover:text-lime">
                  {t('nav.home')}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3 w-3" />
              </li>
              <li>
                <Link to="/destinations" className="transition hover:text-lime">
                  {t('nav.destinations')}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3 w-3" />
              </li>
              <li aria-current="page" className="text-cream/85">
                {destination.name}
              </li>
            </ol>
          </nav>

          <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-2xs font-bold tracking-[0.14em] text-lime uppercase ring-1 ring-white/15">
                {destination.category}
              </span>
              <h1 className="mt-4 text-[clamp(2.4rem,5vw,4rem)] leading-[0.98] font-extrabold tracking-[-0.05em]">
                {destination.name}
              </h1>
              <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] font-semibold text-cream/65">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
                  {destination.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
                  {destination.bestTime}
                </span>
              </p>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-cream/70">
                {destination.description}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:items-stretch">
              <SaveDestinationButton
                destinationId={destination.dbId}
                destinationName={destination.name}
                appearance="dark"
              />
              <Link
                  to={`/plan-trip?destination=${encodeURIComponent(destination.name)}`}
                className="btn btn-lime btn-sm"
              >
                {t('dd.planThisTrip')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-canvas pb-20 md:pb-28">
        <div className="container-x">
          <div className="relative z-10 -mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-line bg-surface p-4 shadow-card"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft text-brand">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-2xs font-bold tracking-[0.13em] text-muted uppercase">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-[15px] font-extrabold tracking-[-0.02em]">
                    {stat.value}
                  </p>
                </div>
              )
            })}
          </div>

          {pinsForSlugs([{ slug: destination.id, name: destination.name }]).length > 0 ? (
            <div className="mt-8 rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8">
              <span className="eyebrow text-accent">{t('dd.whereItIs')}</span>
              <h2 className="mt-3 text-[20px] font-extrabold tracking-[-0.03em]">
                {t('dd.onTheMapTpl').replace('{name}', destination.name)}
              </h2>
              <div className="mt-4">
                <Suspense
                  fallback={
                    <div className="h-72 animate-pulse rounded-2xl bg-canvas" aria-hidden="true" />
                  }
                >
                  <MapCard
                    pins={pinsForSlugs([{ slug: destination.id, name: destination.name }])}
                    label={t('dd.mapLabelTpl').replace('{name}', destination.name)}
                  />
                </Suspense>
              </div>
            </div>
          ) : null}

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <Reveal>
              <div className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8">
                <h2 className="text-[20px] font-extrabold tracking-[-0.03em]">
                  {t('dd.whyGoTpl').replace('{name}', destination.name)}
                </h2>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  {destination.description} {t('dd.whyGoBodyTail')}
                </p>

                <h3 className="mt-6 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
                  {t('dd.highlights')}
                </h3>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {destination.highlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="flex items-start gap-2 rounded-xl bg-canvas/70 px-3 py-2.5 text-[12.5px] font-medium"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="flex h-full flex-col rounded-[1.75rem] bg-forest p-6 text-cream shadow-soft sm:p-8">
                <span className="eyebrow text-lime">{t('dd.planAround')}</span>
                <h2 className="mt-3 text-[20px] font-extrabold tracking-[-0.03em]">
                  {t('dd.bestTimeVisit')}
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-cream/70">
                  {destination.bestTime}. {t('dd.bestTimeNoteTail')}
                </p>

                <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-[12px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-cream/75">{t('search.origin')}</span>
                    <span className="font-bold">{taka(destination.startingFrom)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-cream/75">{t('dd.stayPerNight')}</span>
                    <span className="font-bold">{taka(destination.perPersonPerNight)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-cream/75">{t('dd.transportFromDhaka')}</span>
                    <span className="font-bold">{taka(destination.transportFromDhaka)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-cream/75">{t('dd.travelStyle')}</span>
                    <span className="font-bold">{destination.category}</span>
                  </div>
                </div>

                <Link
                to={`/plan-trip?destination=${encodeURIComponent(destination.name)}`}
                  className="btn btn-lime btn-sm mt-6 w-full"
                >
                  {t('dd.planThisTrip')}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </div>

          {extras.attractions.length > 0 ? (
            <Reveal>
              <div className="mt-12">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <span className="eyebrow text-accent">{t('dd.seeAndDo')}</span>
                    <h2 className="mt-2 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-extrabold tracking-[-0.04em]">
                      {t('dd.popularAttractions')}
                    </h2>
                  </div>
                  <MapPin className="h-5 w-5 text-accent/40" aria-hidden="true" />
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {extras.attractions.map((place) => (
                    <div
                      key={place.name}
                      className="rounded-2xl border border-line bg-surface p-5 shadow-card"
                    >
                      <span className="rounded-full bg-lime-soft px-2.5 py-1 text-2xs font-bold tracking-[0.12em] text-brand uppercase">
                        {place.category}
                      </span>
                      <h3 className="mt-3 text-[15px] font-extrabold tracking-[-0.02em]">
                        {place.name}
                      </h3>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                        {place.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          ) : null}

          {extras.restaurants.length > 0 ? (
            <Reveal>
              <div className="mt-12">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <span className="eyebrow text-accent">{t('dd.eatWell')}</span>
                    <h2 className="mt-2 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-extrabold tracking-[-0.04em]">
                      {t('dd.placesToEat')}
                    </h2>
                  </div>
                  <UtensilsCrossed className="h-5 w-5 text-accent/40" aria-hidden="true" />
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {extras.restaurants.map((place) => (
                    <div
                      key={place.name}
                      className="flex gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-canvas text-accent ring-1 ring-line">
                        <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[14px] font-extrabold tracking-[-0.02em]">
                            {place.name}
                          </h3>
                          <span className="rounded-full bg-canvas px-2 py-0.5 text-2xs font-bold tracking-[0.1em] text-muted uppercase ring-1 ring-line">
                            {place.category}
                          </span>
                        </div>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                          {place.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          ) : null}

          {related.length > 0 ? (
            <Reveal>
              <div className="mt-12">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <span className="eyebrow text-accent">{t('dd.keepGoing')}</span>
                    <h2 className="mt-2 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-extrabold tracking-[-0.04em]">
                      {t('dd.nearbyIdeas')}
                    </h2>
                  </div>
                  <Link to="/destinations" className="btn btn-light btn-sm w-fit">
                    {t('dest.metaTitle')}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map((item) => (
                    <DestinationTile key={item.id} destination={item} />
                  ))}
                </div>
              </div>
            </Reveal>
          ) : null}
        </div>
      </section>
    </>
  )
}
