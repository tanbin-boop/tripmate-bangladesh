import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion'
import type { Variants } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Compass, MapPin, Sparkles } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/language'
import { AnimatedCounter } from './ui/AnimatedCounter'
import { Magnetic } from './ui/Magnetic'
import { Photo } from './ui/Photo'

type HeroSectionProps = {
  onSelectDestination: (name: string) => void
}

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.08 } },
}

const rise: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
}

export function HeroSection({ onSelectDestination }: HeroSectionProps) {
  const { t } = useLanguage()

  const stats = [
    { value: 9, suffix: '', label: t('hero.statDestinations') },
    { value: 6, suffix: '', label: t('hero.statCosts') },
    { value: 12, suffix: '', label: t('hero.statTravellers') },
  ]

  const costRows = [
    { label: t('hero.costTransport'), amount: 3300, width: 34, tone: 'bg-lime' },
    { label: t('hero.costStayFood'), amount: 5300, width: 56, tone: 'bg-cream' },
    { label: t('hero.costGettingAround'), amount: 900, width: 12, tone: 'bg-lime/60' },
  ]

  const reduceMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '16%'])
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.06, 1.18])
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -60])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15])

  return (
    <section
      ref={sectionRef}
      id="home"
      className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-forest-deep text-cream"
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 -z-20"
        style={reduceMotion ? undefined : { y: bgY, scale: bgScale }}
      >
        <Photo
          src="/images/hero-coxs.webp"
          alt="Aerial view of the coastline at Cox's Bazar where forest meets the Bay of Bengal"
          className="h-full w-full object-cover object-center"
          loading="eager"
          fetchPriority="high"
          width={1600}
          height={1000}
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(11,39,33,0.96)_0%,rgba(11,39,33,0.82)_38%,rgba(11,39,33,0.32)_72%,rgba(11,39,33,0.5)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(11,39,33,0.92)_0%,transparent_38%,rgba(11,39,33,0.28)_100%)]"
      />
      <div
        aria-hidden="true"
        className="animate-aurora pointer-events-none absolute -top-24 -left-24 -z-10 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(185,231,105,0.22),transparent_62%)] blur-2xl"
      />

      <motion.div
        style={reduceMotion ? undefined : { y: contentY, opacity: contentOpacity }}
        className="container-x relative z-10 grid flex-1 grid-cols-[minmax(0,1fr)] items-center gap-12 pt-28 pb-24 md:pt-32 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16 lg:pt-36 lg:pb-28"
      >
        <motion.div
          variants={container}
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          className="w-full min-w-0 max-w-2xl"
        >
          <motion.div variants={rise} className="flex items-center gap-3">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-lime/15 ring-1 ring-lime/40">
              <Compass className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
            </span>
            <span className="text-2xs font-bold tracking-[0.24em] text-lime uppercase">
              TripMate · Bangladesh
            </span>
          </motion.div>

          <motion.h1
            variants={rise}
            className="mt-6 text-[clamp(2.7rem,6.4vw,5.1rem)] leading-[0.94] font-extrabold tracking-[-0.055em] text-cream"
          >
            Every taka,{' '}
            <span className="relative inline-block">
              <span className="serif-accent text-glow-lime relative z-10 text-lime">planned</span>
              <motion.span
                aria-hidden="true"
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.85, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="absolute -bottom-1 left-0 h-[3px] w-full origin-left rounded-full bg-gradient-to-r from-lime via-lime-bright to-transparent"
              />
            </span>{' '}
            before you go.
          </motion.h1>

          <motion.p
            variants={rise}
            className="mt-6 max-w-[32rem] text-[15.5px] leading-[1.75] text-cream/75 md:text-[17px]"
          >
            Choose where you’re going, how long, and how many people. We estimate transport,
            stays, food, and getting around — in taka — before you commit to any of it.
          </motion.p>

          <motion.div
            variants={rise}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Magnetic className="inline-flex w-full sm:w-auto">
              <Link
                to="/plan-trip"
                className="btn btn-lime group w-full justify-center px-7 py-4 text-[15px] sm:w-auto"
              >
                Plan a trip
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Magnetic>
            <a
              href="#destinations"
              className="btn btn-ghost-light group w-full justify-center px-7 py-4 text-[15px] sm:w-auto"
            >
              Browse destinations
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          </motion.div>

          <motion.dl
            variants={rise}
            className="mt-11 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col gap-1">
                <dt className="order-2 text-[11px] leading-tight font-medium text-cream/60">
                  {stat.label}
                </dt>
                <dd className="order-1 text-[2rem] leading-none font-extrabold tracking-[-0.045em] text-cream tabular-nums">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                  <span className="text-lime">.</span>
                </dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 30, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full min-w-0 max-w-[430px] lg:ml-auto"
        >
          <div
            aria-hidden="true"
            className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-lime/12 blur-2xl"
          />

          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -12, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-forest-deep/55 p-5 shadow-[0_40px_90px_-32px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-2xs font-bold tracking-[0.14em] text-cream uppercase ring-1 ring-white/15">
                <Sparkles className="h-3 w-3 text-lime" aria-hidden="true" />
                Sample plan
              </span>
              <span className="text-2xs font-semibold tracking-[0.16em] text-cream/55 uppercase">
                21.43° N · 91.98° E
              </span>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <Photo
                src="/images/coxs-thumb.webp"
                alt=""
                className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/15"
                width={240}
                height={240}
              />
              <div className="min-w-0">
                <p className="text-[17px] font-extrabold tracking-[-0.02em]">Cox’s Bazar</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-cream/60">
                  <MapPin className="h-3 w-3 text-lime" aria-hidden="true" />2 nights · 2 travellers
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-end justify-between gap-3 border-b border-white/12 pb-5">
              <div>
                <span className="text-[10px] font-bold tracking-[0.16em] text-cream/55 uppercase">
                  Estimated total
                </span>
                <div className="mt-1 text-[2.4rem] leading-none font-extrabold tracking-[-0.05em] text-cream tabular-nums">
                  ৳9,500
                </div>
              </div>
              <span className="mb-1 rounded-full bg-lime/15 px-2.5 py-1 text-[11px] font-bold text-lime tabular-nums">
                ৳4,750 each
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {costRows.map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-[11.5px] font-medium text-cream/70">
                    <span>{row.label}</span>
                    <span className="font-bold text-cream tabular-nums">
                      ৳{row.amount.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={reduceMotion ? false : { width: 0 }}
                      animate={{ width: `${row.width}%` }}
                      transition={{ duration: 1, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full rounded-full ${row.tone}`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onSelectDestination("Cox's Bazar")}
              className="group mt-6 flex w-full items-center justify-between gap-3 rounded-xl bg-white p-3.5 text-left text-ink transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,0.6)]"
            >
              <span>
                <span className="block text-[13.5px] font-extrabold tracking-[-0.01em]">
                  Plan this trip
                </span>
                <span className="mt-0.5 block text-[10.5px] font-medium text-muted">
                  Illustrative estimate, not a live quote
                </span>
              </span>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lime-soft text-forest transition duration-300 group-hover:bg-lime">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute -right-3 -top-4 hidden rotate-6 rounded-2xl border border-white/20 bg-cream px-3.5 py-2.5 text-forest shadow-xl sm:block"
          >
            <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] uppercase">
              <span className="relative flex h-2 w-2">
                <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-pine/60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-pine" />
              </span>
              Live preview
            </span>
          </motion.div>
        </motion.div>
      </motion.div>

      <div className="relative z-10 flex justify-center pb-6">
        <a
          href="#search"
          className="group inline-flex flex-col items-center gap-2 text-2xs font-bold tracking-[0.2em] text-cream/55 uppercase transition hover:text-lime"
        >
          Start planning
          <span className="grid h-9 w-9 place-items-center rounded-full border border-white/20 transition group-hover:border-lime/50">
            <motion.span
              animate={reduceMotion ? undefined : { y: [0, 5, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <ArrowRight className="h-4 w-4 rotate-90" aria-hidden="true" />
            </motion.span>
          </span>
        </a>
      </div>
    </section>
  )
}
