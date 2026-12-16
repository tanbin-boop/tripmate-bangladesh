import { Search, X } from 'lucide-react'
import { useLanguage } from '../../context/language'

type DestinationFiltersProps = {
  query: string
  category: string
  categories: string[]
  resultCount: number
  totalCount: number
  loading?: boolean
  onQueryChange: (value: string) => void
  onCategoryChange: (value: string) => void
}

export function DestinationFilters({
  query,
  category,
  categories,
  resultCount,
  totalCount,
  loading = false,
  onQueryChange,
  onCategoryChange,
}: DestinationFiltersProps) {
  const { t } = useLanguage()
  const options = ['All', ...categories]
  const filtered = Boolean(query.trim()) || category !== 'All'

  return (
    <div className="mt-8 rounded-[1.5rem] border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="field-shell flex w-full items-center gap-2.5 lg:max-w-sm">
          <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <label htmlFor="destination-search" className="sr-only">
            {t('df.searchLabel')}
          </label>
          <input
            id="destination-search"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t('df.searchPlaceholder')}
            className="field-control placeholder:font-medium placeholder:text-muted"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t('df.clearSearchAria')}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-canvas hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
          {loading
            ? t('df.loading')
            : filtered
              ? t('df.countOfTpl').replace('{a}', String(resultCount)).replace('{b}', String(totalCount))
              : t(totalCount === 1 ? 'df.countOneTpl' : 'df.countManyTpl').replace('{total}', String(totalCount))}
        </p>
      </div>

      <div
        role="group"
        aria-label={t('df.filterAria')}
        className="hide-scrollbar mt-4 flex gap-2 overflow-x-auto pb-0.5"
      >
        {options.map((option) => {
          const active = category === option
          return (
            <button
              key={option}
              type="button"
              onClick={() => onCategoryChange(option)}
              aria-pressed={active}
              className={`inline-flex min-h-9 shrink-0 items-center rounded-full px-4 py-2 text-[12px] font-bold tracking-[-0.01em] transition ${
                active
                  ? 'bg-forest text-cream shadow-[0_8px_20px_-14px_rgba(18,59,50,0.8)]'
                  : 'bg-canvas text-muted ring-1 ring-line hover:bg-lime-soft hover:text-brand'
              }`}
            >
              {option === 'All' ? t('bk.all') : option}
            </button>
          )
        })}
      </div>
    </div>
  )
}
