import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { useDestinations } from '../hooks/useDestinations'
import { useLanguage } from '../context/language'
import { DestinationCard } from './DestinationCard'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'
import { TiltCard } from './ui/TiltCard'

type PopularDestinationsProps = {
  onSelect: (name: string) => void
}

export function PopularDestinations({ onSelect }: PopularDestinationsProps) {
  const { t } = useLanguage()
  const { data: destinations, loading } = useDestinations()
  const [expanded, setExpanded] = useState(false)
  const reduceMotion = useReducedMotion()
  const featuredDestinations = destinations.filter((destination) => destination.featured)
  const featured = featuredDestinations.slice(0, 6)
  const featuredIds = new Set(featured.map((destination) => destination.id))
  const extra = destinations.filter((destination) => !featuredIds.has(destination.id))

  return (
    <section id="destinations" className="section-y border-y border-line bg-surface">
      <div className="container-x">
        <Reveal blur>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow={t('home.popularEyebrow')}
              title={t('home.popularTitle')}
              description="A handful of places worth planning around, from the coast to the hills."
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
          {loading && destinations.length === 0
            ? [0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-72 animate-pulse rounded-2xl bg-canvas"
                  aria-hidden="true"
                />
              ))
            : featured.map((destination, index) => (
            <Reveal key={destination.id} delay={(index % 3) * 0.06} className="h-full">
              <TiltCard className="h-full rounded-2xl">
                <DestinationCard destination={destination} onSelect={onSelect} />
              </TiltCard>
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
                  <TiltCard key={destination.id} className="h-full rounded-2xl">
                    <DestinationCard destination={destination} onSelect={onSelect} />
                  </TiltCard>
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
