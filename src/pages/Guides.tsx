import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  Languages,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDestinations } from '../hooks/useDestinations'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  collectLanguages,
  fetchPublicGuides,
  filterPublicGuides,
} from '../lib/guideDirectory'
import type { PublicGuide } from '../lib/guideDirectory'
import { formatBdt } from '../lib/guideServices'

export function Guides() {
  usePageMeta({
    title: 'Local guides',
    description:
      'Browse verified local guides across Bangladesh. Filter by destination and language, then explore their profiles.',
  })

  const { data: destinations } = useDestinations()
  const [guides, setGuides] = useState<PublicGuide[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [destination, setDestination] = useState('')
  const [language, setLanguage] = useState('')

  useEffect(() => {
    let active = true

    fetchPublicGuides().then((result) => {
      if (!active) return
      setGuides(result.data)
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [reloadKey])

  const destinationNames = useMemo(
    () => new Map(destinations.map((item) => [item.id, item.name])),
    [destinations],
  )
  const languages = useMemo(() => collectLanguages(guides), [guides])
  const filtered = useMemo(
    () => filterPublicGuides(guides, { query, destination, language }),
    [guides, query, destination, language],
  )
  const hasFilters = query.trim().length > 0 || destination !== '' || language !== ''

  function resetFilters() {
    setQuery('')
    setDestination('')
    setLanguage('')
  }

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <section className="bg-canvas pt-28 pb-16 md:pt-32 md:pb-24">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[2rem] bg-forest p-6 text-cream shadow-soft sm:p-9">
          <span
            aria-hidden="true"
            className="absolute -top-24 -right-20 h-64 w-64 rounded-full border border-white/10"
          />
          <span
            aria-hidden="true"
            className="absolute -right-8 -bottom-28 h-56 w-56 rounded-full bg-lime/10 blur-3xl"
          />

          <div className="relative grid gap-7 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
            <div>
              <span className="eyebrow text-lime">Local guides</span>
              <h1 className="mt-4 max-w-2xl text-[clamp(2.1rem,5vw,3.8rem)] leading-[1.01] font-extrabold tracking-[-0.05em]">
                People who know the <span className="serif-accent text-lime">roads.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-cream/70 sm:text-[14px]">
                Verified guides from across Bangladesh. Find someone who knows the language,
                the food, and the shortcuts worth taking.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <HeroStat value={loading ? '…' : String(guides.length)} label="Approved" />
              <HeroStat value={String(destinations.length)} label="Destinations" />
              <HeroStat value="Manual" label="Review" />
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-[1.5rem] border border-line bg-surface p-3.5 shadow-card">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
            <div className="field-shell flex items-center gap-2">
              <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, specialty, or city"
                aria-label="Search guides"
                className="field-control"
              />
            </div>

            <div className="field-shell flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <select
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                aria-label="Filter by destination"
                className="field-control cursor-pointer"
              >
                <option value="">All destinations</option>
                {destinations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            </div>

            <div className="field-shell flex items-center gap-2">
              <Languages className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Filter by language"
                className="field-control cursor-pointer"
              >
                <option value="">Any language</option>
                {languages.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            </div>

            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="btn btn-light btn-sm w-full whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 sm:col-span-2 lg:col-span-1 lg:w-auto"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12px] font-semibold text-muted">
            {loading
              ? 'Finding local guides…'
              : `${filtered.length} ${filtered.length === 1 ? 'guide' : 'guides'} found`}
          </p>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-muted">
            <BadgeCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Only approved profiles are listed
          </span>
        </div>

        {error ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              {error}
            </span>
            <button
              type="button"
              onClick={refresh}
              className="font-bold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="overflow-hidden rounded-2xl bg-surface/70">
                <div className="aspect-[16/10] animate-pulse bg-line/60" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-2/3 animate-pulse rounded-full bg-line/60" />
                  <div className="h-3 w-1/2 animate-pulse rounded-full bg-line/50" />
                  <div className="h-3 w-full animate-pulse rounded-full bg-line/40" />
                </div>
              </div>
            ))}
          </div>
        ) : !error && filtered.length === 0 ? (
          <div className="mt-5 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center sm:p-10">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-lime-soft text-brand">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-[18px] font-extrabold tracking-[-0.035em]">
              {guides.length === 0 ? 'No approved guides yet.' : 'No guides match those filters.'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
              {guides.length === 0
                ? 'Guide applications are reviewed manually. New profiles will appear here as soon as they are approved.'
                : 'Try a different destination, language, or search term.'}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              {guides.length === 0 ? (
                <Link to="/guide/apply" className="btn btn-dark btn-sm">
                  Become a guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <button type="button" onClick={resetFilters} className="btn btn-dark btn-sm">
                  Clear filters
                </button>
              )}
              <Link to="/destinations" className="btn btn-light btn-sm">
                Explore destinations
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((guide) => (
              <li key={guide.id}>
                <Link
                  to={`/guides/${guide.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition duration-300 hover:-translate-y-1 hover:border-pine/25 hover:shadow-lift"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-forest">
                    {guide.cover_photo_url || guide.profile_photo_url ? (
                      <img
                        src={guide.cover_photo_url ?? guide.profile_photo_url ?? ''}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="grid h-full place-items-center text-[42px] font-extrabold text-lime/80">
                        {guide.display_name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-forest/85 px-2.5 py-1.5 text-2xs font-bold tracking-[0.1em] text-cream uppercase backdrop-blur">
                      <BadgeCheck className="h-3 w-3 text-lime" aria-hidden="true" />
                      Verified
                    </span>
                    {guide.starting_price_bdt !== null ? (
                      <span className="absolute right-3 bottom-3 rounded-full bg-surface/90 px-2.5 py-1.5 text-[10px] font-extrabold text-brand shadow-card backdrop-blur">
                        From {formatBdt(guide.starting_price_bdt)}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-[15px] font-extrabold tracking-[-0.03em]">
                          {guide.display_name}
                        </h2>
                        <p className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-muted">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          {guide.base_location || 'Bangladesh'}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-muted transition group-hover:text-accent"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                      {guide.bio || 'Local guide ready to show you the places they know best.'}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {guide.languages.slice(0, 3).map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-canvas px-2.5 py-1 text-2xs font-bold text-ink"
                        >
                          {item}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/80 pt-3.5">
                      <span className="text-[10px] font-semibold text-muted">
                        {guide.years_experience > 0
                          ? `${guide.years_experience} ${
                              guide.years_experience === 1 ? 'year' : 'years'
                            } guiding`
                          : 'New local guide'}
                      </span>
                      <span className="line-clamp-1 text-[10px] text-muted">
                        {guide.service_areas
                          .slice(0, 2)
                          .map((slug) => destinationNames.get(slug) ?? slug)
                          .join(' · ') || 'Bangladesh'}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[1.75rem] bg-forest p-6 text-cream shadow-soft sm:flex-row sm:items-center sm:p-7">
          <div>
            <p className="text-[17px] font-extrabold tracking-[-0.035em]">
              Know a place better than a map does?
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-cream/65">
              Apply to guide with TripMate. Every profile is reviewed manually.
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

function HeroStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-white/8 p-3 ring-1 ring-white/10">
      <p className="text-[17px] leading-none font-extrabold tracking-[-0.04em]">{value}</p>
      <p className="mt-1.5 text-2xs font-bold tracking-[0.12em] text-cream/70 uppercase">
        {label}
      </p>
    </div>
  )
}
