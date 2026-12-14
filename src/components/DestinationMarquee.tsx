import { destinations } from '../data/destinations'
import { Marquee } from './ui/Marquee'

function DestinationNames({ hidden = false }: { hidden?: boolean }) {
  return (
    <span className="flex items-center" aria-hidden={hidden || undefined}>
      {destinations.map((destination, index) => (
        <span key={destination.id} className="flex items-center">
          <span
            className={`px-6 text-[clamp(1.35rem,2.4vw,2.15rem)] leading-none font-extrabold tracking-[-0.035em] ${
              index % 2 === 0 ? 'text-ink/85' : 'serif-accent text-pine/85'
            }`}
          >
            {destination.name}
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-lime" />
        </span>
      ))}
    </span>
  )
}

export function DestinationMarquee() {
  return (
    <div className="relative overflow-hidden border-y border-line bg-cream py-5">
      <Marquee slow>
        <DestinationNames />
        <DestinationNames hidden />
      </Marquee>
    </div>
  )
}
