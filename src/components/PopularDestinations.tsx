import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { destinations } from '../data/destinations'
import { DestinationCard } from './DestinationCard'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'

type PopularDestinationsProps = {
  onSelect: (name: string) => void
}

export function PopularDestinations({ onSelect }: PopularDestinationsProps) {
  const [expanded, setExpanded] = useState(false)
  const reduceMotion = useReducedMotion()
  const featured = destinations.filter((destination) => destination.featured)
  const extra = destinations.filter((destination) => !destination.featured)

  return (
    <section id="destinations" className="section-y border-y border-line bg-white">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow="Signature destinations"
              title={
                <>
                  Where will you{' '}
                  <span className="serif-accent text-pine">go next?</span>
                </>
              }
              description="Explore some of the most loved destinations across Bangladesh."
            />
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              className="btn btn-light btn-sm group w-fit shrink-0"
            >
              {expanded ? (
                <>
                  Show fewer destinations
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Explore all destinations
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((destination, index) => (
            <Reveal key={destination.id} delay={(index % 3) * 0.05} className="h-full">
              <DestinationCard destination={destination} onSelect={onSelect} />
            </Reveal>
          ))}
        </div>

        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                {extra.map((destination) => (
                  <DestinationCard
                    key={destination.id}
                    destination={destination}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <Reveal delay={0.1}>
          <p className="mt-6 text-center text-[11.5px] text-muted">
            Starting prices are illustrative per-person estimates. Select a destination to
            build your own plan.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
