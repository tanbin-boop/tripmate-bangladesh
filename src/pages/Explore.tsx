import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Droplets,
  Landmark,
  Mountain,
  RefreshCw,
  Search,
  Sun,
  Trees,
  Waves,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DestinationTile } from '../components/destinations/DestinationTile'
import { Photo } from '../components/ui/Photo'
import { Reveal } from '../components/ui/Reveal'
import { SectionHeading } from '../components/ui/SectionHeading'
import { useLanguage } from '../context/language'
import { useDestinations } from '../hooks/useDestinations'
import { usePageMeta } from '../hooks/usePageMeta'

type TravelStyle = {
  name: string
  icon: LucideIcon
  blurb: string
  bnName?: string
  bnBlurb?: string
}

const travelStyles: TravelStyle[] = [
  { name: 'Beach', icon: Waves, blurb: 'Sand, sunsets, seafood', bnName: 'সৈকত', bnBlurb: 'বালি, সূর্যাস্ত, সামুদ্রিক খাবার' },
  { name: 'Mountains', icon: Mountain, blurb: 'Clouds and ridge views', bnName: 'পাহাড়', bnBlurb: 'মেঘ আর পাহাড়ের চূড়া' },
  { name: 'Nature', icon: Trees, blurb: 'Tea gardens and forests', bnName: 'প্রকৃতি', bnBlurb: 'চা বাগান আর বন' },
  { name: 'Island', icon: Sun, blurb: 'Slow days by the water', bnName: 'দ্বীপ', bnBlurb: 'পানির ধারে ধীর দিন' },
  { name: 'Adventure', icon: Compass, blurb: 'Hills, trails, and lakes', bnName: 'অ্যাডভেঞ্চার', bnBlurb: 'পাহাড়, পথ আর হ্রদ' },
  { name: 'Wetlands', icon: Droplets, blurb: 'Haors and houseboats', bnName: 'জলাভূমি', bnBlurb: 'হাওর আর হাউসবোট' },
  { name: 'Heritage', icon: Landmark, blurb: 'Old lanes and history', bnName: 'ঐতিহ্য', bnBlurb: 'পুরোনো গলি আর ইতিহাস' },
]

export function Explore() {
  const { lang, t } = useLanguage()
  usePageMeta({
    title: t('ex.metaTitle'),
    description: t('ex.metaDesc'),
    path: '/explore',
  })

  const { data, loading, error, reload } = useDestinations()
  const [term, setTerm] = useState('')
  const navigate = useNavigate()

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const destination of data) {
      map.set(destination.category, (map.get(destination.category) ?? 0) + 1)
    }
    return map
  }, [data])

  const featured = data.filter((destination) => destination.featured)

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = term.trim()
    navigate(value ? `/destinations?q=${encodeURIComponent(value)}` : '/destinations')
  }

  return (
    <>
      <section className="bg-canvas pt-32 pb-16 md:pt-36 md:pb-20">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <Reveal>
              <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                  aria-hidden="true"
                />
                {t('nav.explore')}
              </span>
              <h1 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1.02] font-extrabold tracking-[-0.05em]">
                {t('ex.titleStart')} <span className="serif-accent text-accent">{t('ex.titleAccent')}</span>
              </h1>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
                {t('ex.intro')}
              </p>

              <form onSubmit={handleSearch} className="mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row">
                <div className="field-shell flex flex-1 items-center gap-2.5">
                  <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <label htmlFor="explore-search" className="sr-only">
                    {t('df.searchLabel')}
                  </label>
                  <input
                    id="explore-search"
                    type="search"
                    value={term}
                    onChange={(event) => setTerm(event.target.value)}
                    placeholder={t('ex.searchPlaceholder')}
                    className="field-control placeholder:font-medium placeholder:text-muted"
                  />
                </div>
                <button type="submit" className="btn btn-dark">
                  {t('ex.searchBtn')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
                <span>{t('ex.tryLabel')}</span>
                {['Beach', 'Mountains', 'Heritage'].map((name) => (
                  <Link
                    key={name}
                    to={`/destinations?category=${encodeURIComponent(name)}`}
                    className="rounded-full bg-surface px-2.5 py-1 ring-1 ring-line transition hover:bg-lime-soft hover:text-brand"
                  >
                    {name === 'Beach' ? t('exp.beachCategory') : name === 'Mountains' ? t('exp.mountainsCategory') : t('ex.catHeritage')}
                  </Link>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-soft">
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-pine">
                  <Photo
                    src="/images/sajek-valley-2026.webp"
                    alt={t('ex.altText')}
                    className="h-full w-full object-cover"
                    width={1200}
                    height={900}
                    loading="eager"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-forest/10 to-transparent"
                  />
                  <div className="absolute right-4 bottom-4 left-4">
                    <span className="text-2xs font-bold tracking-[0.16em] text-lime uppercase">
                      {t('ex.featuredEscape')}
                    </span>
                    <p className="mt-1 text-[20px] font-extrabold tracking-[-0.03em] text-cream">
                      {t('ex.sajek')}
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-medium text-cream/65">
                      {t('ex.sajekBlurb')}
                    </p>
                    <Link
                      to="/destinations/sajek-valley"
                      className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-cream transition hover:text-lime"
                    >
                      {t('ex.viewDestination')}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section-y border-y border-line bg-surface">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              eyebrow={t('ex.stylesEyebrow')}
              title={
                <>
                  {t('ex.stylesTitleStart')} <span className="serif-accent text-accent">{t('ex.stylesTitleAccent')}</span>
                </>
              }
              description={t('ex.stylesDesc')}
            />
          </Reveal>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {travelStyles.map((style, index) => {
              const Icon = style.icon
              const count = counts.get(style.name) ?? 0
              return (
                <Reveal key={style.name} delay={(index % 4) * 0.04} className="h-full">
                  <Link
                    to={`/destinations?category=${encodeURIComponent(style.name)}`}
                    className="group flex h-full flex-col rounded-2xl border border-line bg-canvas/50 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-pine/25 hover:bg-canvas hover:shadow-card"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface text-accent ring-1 ring-line transition group-hover:bg-forest group-hover:text-lime">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-muted transition group-hover:text-accent"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="mt-4 text-[14px] font-extrabold tracking-[-0.02em]">
                      {lang === 'bn' && style.bnName ? style.bnName : style.name}
                    </span>
                    <span className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                      {lang === 'bn' && style.bnBlurb ? style.bnBlurb : style.blurb}
                    </span>
                    <span className="mt-3 text-[10px] font-bold tracking-[0.12em] text-accent uppercase">
                      {loading ? t('ex.loading') : `${count} ${t(count === 1 ? 'ex.placeOne' : 'ex.placeMany')}`}
                    </span>
                  </Link>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section-y bg-canvas">
        <div className="container-x">
          <Reveal>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading
                eyebrow={t('ex.featuredEyebrow')}
                title={
                  <>
                    {t('ex.featuredTitleStart')} <span className="serif-accent text-accent">{t('ex.featuredTitleAccent')}</span>
                  </>
                }
                description={t('ex.featuredDesc')}
              />
              <Link to="/destinations" className="btn btn-light btn-sm w-fit shrink-0">
                {t('dest.metaTitle')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          {error ? (
            <div className="mt-8 rounded-[1.5rem] border border-clay/20 bg-clay/8 p-6 text-center">
              <p className="text-[12.5px] leading-relaxed text-muted">{error}</p>
              <button type="button" onClick={reload} className="btn btn-dark btn-sm mt-4">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {t('trip.tryAgain')}
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {loading
                ? Array.from({ length: 3 }, (_, index) => (
                    <div
                      key={index}
                      className="h-[340px] animate-pulse rounded-2xl border border-line bg-surface"
                      aria-hidden="true"
                    />
                  ))
                : featured.map((destination) => (
                    <DestinationTile key={destination.id} destination={destination} />
                  ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-canvas pb-20 md:pb-28">
        <div className="container-x">
          <Reveal>
            <div className="relative overflow-hidden rounded-[1.75rem] bg-forest p-7 text-cream shadow-soft sm:p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full bg-lime/10 blur-3xl"
              />
              <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <span className="eyebrow text-lime">{t('ex.readyEyebrow')}</span>
                  <h2 className="mt-3 max-w-lg text-[clamp(1.6rem,3vw,2.2rem)] leading-[1.05] font-extrabold tracking-[-0.04em]">
                    {t('ex.readyTitle')}
                  </h2>
                  <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-cream/60">
                    {t('ex.readyBody')}
                  </p>
                </div>
                <Link to="/plan-trip" className="btn btn-lime btn-sm w-fit shrink-0">
                  {t('nav.planTrip')}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
