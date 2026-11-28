import { Compass, RefreshCw, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useDestinations } from '../../hooks/useDestinations'
import { DestinationFilters } from './DestinationFilters'
import { DestinationTile } from './DestinationTile'

export function DestinationBrowser() {
  const { data, loading, error, usingFallback, reload } = useDestinations()
  const [searchParams, setSearchParams] = useSearchParams()

  const query = searchParams.get('q') ?? ''
  const requestedCategory = searchParams.get('category') ?? 'All'

  const categories = useMemo(() => {
    const seen = new Set<string>()
    for (const destination of data) seen.add(destination.category)
    return Array.from(seen).sort((a, b) => a.localeCompare(b))
  }, [data])

  const category =
    requestedCategory !== 'All' &&
    categories.length > 0 &&
    !categories.includes(requestedCategory)
      ? 'All'
      : requestedCategory

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()

    return data.filter((destination) => {
      if (category !== 'All' && destination.category !== category) return false
      if (!term) return true

      return [destination.name, destination.location, destination.category, destination.description]
        .concat(destination.highlights)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [data, category, query])

  function updateParam(key: string, value: string) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (!value || value === 'All') next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  return (
    <div>
      <DestinationFilters
        query={query}
        category={category}
        categories={categories}
        resultCount={filtered.length}
        totalCount={data.length}
        loading={loading}
        onQueryChange={(value) => updateParam('q', value)}
        onCategoryChange={(value) => updateParam('category', value)}
      />

      {usingFallback && !loading ? (
        <p className="mt-4 rounded-2xl border border-clay/20 bg-clay/8 px-4 py-3 text-[11.5px] leading-relaxed text-clay">
          Showing the built-in destination list. Live data and saving are temporarily
          unavailable.
        </p>
      ) : null}

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-[340px] animate-pulse rounded-[1.5rem] border border-line bg-white"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-[1.5rem] border border-clay/20 bg-clay/8 p-6 text-center sm:p-8">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-clay ring-1 ring-clay/15">
            <RefreshCw className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-[18px] font-extrabold tracking-[-0.03em]">
            Destinations did not load.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">{error}</p>
          <button type="button" onClick={reload} className="btn btn-dark btn-sm mt-5">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-[1.5rem] border border-dashed border-line bg-white p-8 text-center shadow-card sm:p-12">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lime-soft text-forest">
            {query.trim() ? (
              <SearchX className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Compass className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <h2 className="mt-5 text-[20px] font-extrabold tracking-[-0.03em]">
            No destinations match.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
            Try a different search term or clear the filters to see all eight destinations.
          </p>
          <button type="button" onClick={clearFilters} className="btn btn-dark btn-sm mt-6">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((destination) => (
            <DestinationTile key={destination.id} destination={destination} />
          ))}
        </div>
      )}
    </div>
  )
}
