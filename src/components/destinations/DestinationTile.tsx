import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { DestinationRecord } from '../../lib/destinations'
import { useLanguage } from '../../context/language'
import { Photo } from '../ui/Photo'
import { SaveDestinationButton } from './SaveDestinationButton'

type DestinationTileProps = {
  destination: DestinationRecord
}

export function DestinationTile({ destination }: DestinationTileProps) {
  const { t } = useLanguage()
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-card transition duration-500 hover:-translate-y-1 hover:shadow-lift">
      <Link
        to={`/destinations/${destination.id}`}
        aria-label={t('dt.viewAriaTpl').replace('{name}', destination.name)}
        className="flex flex-1 flex-col rounded-lg focus-visible:outline-offset-4"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-pine">
          <Photo
            src={destination.image}
            alt={destination.imageAlt}
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
            width={1200}
            height={900}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-forest/55 via-transparent to-forest/5"
          />
          <span className="absolute top-3 left-3 rounded-full bg-surface/92 px-2.5 py-1 text-2xs font-bold tracking-[0.13em] text-brand uppercase backdrop-blur-sm">
            {destination.category}
          </span>
          <span className="absolute right-3 bottom-3 left-3 flex items-center gap-1.5 text-[10.5px] font-semibold text-cream/85">
            <MapPin className="h-3 w-3 shrink-0 text-lime" aria-hidden="true" />
            <span className="truncate">{destination.location}</span>
          </span>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <h3 className="text-[17px] font-extrabold tracking-[-0.03em]">{destination.name}</h3>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
            {destination.description}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line/80 pt-3.5">
            <span className="text-[10px] font-bold tracking-[0.08em] text-accent uppercase transition duration-300 lg:translate-y-1 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100">
              {t('g.from')} ৳{destination.startingFrom.toLocaleString('en-US')}
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-ink">
              {t('dt.viewDetails')}
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </Link>

      <div className="absolute top-4 right-4 z-10">
        <SaveDestinationButton
          destinationId={destination.dbId}
          destinationName={destination.name}
          appearance="icon"
        />
      </div>
    </article>
  )
}
