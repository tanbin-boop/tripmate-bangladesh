import { motion, useReducedMotion } from 'framer-motion'
import type { Variants } from 'framer-motion'
import { ArrowUpRight, Compass, MapPin } from 'lucide-react'
import { Photo } from './ui/Photo'

type HeroSectionProps = {
  onSelectDestination: (name: string) => void
}

const container: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.09, delayChildren: 0.08 },
  },
}

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
}

export function HeroSection({ onSelectDestination }: HeroSectionProps) {
  const reduceMotion = useReducedMotion()

  return (
    <section id="home" className="relative overflow-hidden bg-forest text-cream">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_80%_at_8%_0%,rgba(185,231,105,0.12),transparent_55%),radial-gradient(70%_70%_at_100%_100%,rgba(30,102,82,0.55),transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-[-8rem] h-[560px] w-[560px] rounded-full border border-lime/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-[-4rem] h-[360px] w-[360px] rounded-full border border-lime/10"
      />

      <div className="container-x relative grid items-center gap-12 pt-28 pb-28 md:pt-32 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:pt-36 lg:pb-44 xl:gap-16">
        <motion.div
          variants={container}
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          className="relative z-10"
        >
          <motion.div variants={fadeUp}>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-[10px] font-bold tracking-[0.22em] text-lime uppercase backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25" aria-hidden="true" />
              Explore Bangladesh, your way
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="mt-6 max-w-[12ch] text-[clamp(2.6rem,6.4vw,5.1rem)] leading-[0.97] font-extrabold tracking-[-0.055em] text-cream"
          >
            Your next <span className="serif-accent text-lime">adventure</span> starts with a plan.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="mt-6 max-w-[30rem] text-[15px] leading-[1.75] text-cream/65 md:text-[16.5px]"
          >
            Discover amazing destinations, plan smarter journeys, and make every taka
            count. Your entire trip, planned in one place.
          </motion.p>

          <motion.div variants={fadeUp} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a href="#search" className="btn btn-lime group px-7 py-4">
              Plan My Trip
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
            <a href="#destinations" className="btn btn-ghost-light group px-7 py-4">
              <Compass
                className="h-4 w-4 text-lime transition-transform duration-500 group-hover:rotate-45"
                aria-hidden="true"
              />
              Explore Destinations
            </a>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[12px] font-medium text-cream/50"
          >
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
              Made for travellers across Bangladesh.
            </span>
            <span className="hidden h-1 w-1 rounded-full bg-cream/25 sm:block" aria-hidden="true" />
            <span>Free to plan · No account needed</span>
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto w-full max-w-[460px] sm:max-w-[520px] lg:ml-auto"
        >
          <div
            aria-hidden="true"
            className="absolute -inset-3 hidden rounded-[2.4rem] border border-white/10 sm:block"
          />

          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.6rem] bg-pine ring-1 ring-white/12 sm:aspect-[4/5] sm:rounded-[2rem]">
            <motion.div
              initial={reduceMotion ? false : { scale: 1.07 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full"
            >
              <Photo
                src="/images/hero-coxs.webp"
                alt="Aerial view of the long coastline at Cox's Bazar, where the forest meets the Bay of Bengal"
                className="h-full w-full object-cover object-center saturate-[1.04]"
                loading="eager"
                fetchPriority="high"
                width={1200}
                height={1500}
              />
            </motion.div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-forest/90 via-forest/10 to-forest/25"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-forest/15 mix-blend-multiply"
            />

            <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-forest/45 px-3 py-1.5 text-[9.5px] font-bold tracking-[0.16em] text-cream uppercase backdrop-blur-md">
              <MapPin className="h-3 w-3 text-lime" aria-hidden="true" />
              Cox’s Bazar · Bay of Bengal
            </span>

            <div className="absolute right-4 bottom-4 text-right text-[9px] font-semibold tracking-[0.2em] text-cream/55 uppercase">
              <span className="block">21.43° N</span>
              <span className="block">91.98° E</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectDestination("Cox's Bazar")}
            className="group relative z-20 mx-4 -mt-12 flex w-[calc(100%-2rem)] items-center gap-3 rounded-2xl bg-white p-3.5 text-left text-ink shadow-[0_28px_60px_-24px_rgba(11,39,33,0.65)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_34px_70px_-24px_rgba(11,39,33,0.7)] sm:absolute sm:bottom-5 sm:left-5 sm:mx-0 sm:mt-0 sm:w-[278px] sm:p-4 lg:-left-12"
            aria-label="Plan a trip to Cox's Bazar"
          >
            <Photo
              src="/images/coxs-thumb.webp"
              alt=""
              className="h-12 w-12 shrink-0 rounded-xl object-cover sm:h-14 sm:w-14"
              width={240}
              height={240}
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-start justify-between gap-2">
                <span>
                  <span className="block text-[14px] font-extrabold tracking-[-0.02em]">
                    Cox’s Bazar
                  </span>
                  <span className="mt-0.5 block text-[10.5px] font-medium text-muted">
                    One of Bangladesh’s favourite coastal escapes
                  </span>
                </span>
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime-soft text-forest transition duration-300 group-hover:bg-lime">
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </span>
              <span className="mt-2 flex items-baseline gap-1 border-t border-line pt-2">
                <span className="text-[10px] font-medium text-muted">From</span>
                <span className="text-[15px] font-extrabold tracking-[-0.02em]">৳3,500</span>
                <span className="text-[10px] font-medium text-muted">/ person</span>
              </span>
              <span className="mt-1 block text-[8.5px] font-bold tracking-[0.13em] text-muted/70 uppercase">
                Illustrative starting estimate
              </span>
            </span>
          </button>
        </motion.div>
      </div>
    </section>
  )
}
