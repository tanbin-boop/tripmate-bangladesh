import { DestinationBrowser } from '../components/destinations/DestinationBrowser'
import { Reveal } from '../components/ui/Reveal'
import { usePageMeta } from '../hooks/usePageMeta'

export function Destinations() {
  usePageMeta({
    title: 'All destinations',
    description:
      'The full TripMate directory of destinations in Bangladesh, with costs, highlights, places to eat, and direct trip planning.',
    path: '/destinations',
  })

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <Reveal>
          <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
            <span
              className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
              aria-hidden="true"
            />
            All destinations
          </span>
          <h1 className="mt-4 max-w-3xl text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Every corner, <span className="serif-accent text-accent">indexed.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
            Search the full directory by name, region, or travel style. Every destination links to
            a detail page with highlights, places to eat, costs, and a direct hand-off into the
            planner.
          </p>
        </Reveal>

        <DestinationBrowser />
      </div>
    </section>
  )
}
