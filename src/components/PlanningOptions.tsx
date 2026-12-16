import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/language'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'
import { Photo } from './ui/Photo'

const destinationFeatures = [
  'Compare transportation',
  'Explore accommodation',
  'Discover attractions',
  'Estimate total expenses',
]

const budgetFeatures = [
  'Set your total budget',
  'Find affordable transport',
  'Discover budget stays',
  'Optimize your expenses',
]

export function PlanningOptions() {
  const { t } = useLanguage()
  return (
    <section className="section-y bg-canvas">
      <div className="container-x">
        <Reveal blur>
          <SectionHeading
            eyebrow={t('home.optionsEyebrow')}
            title={t('home.optionsTitle')}
            description={t('home.optionsDescription')}
          />
        </Reveal>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <Reveal delay={0.04} className="h-full">
            <article className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-line bg-surface p-2.5 shadow-card transition duration-500 hover:-translate-y-1 hover:shadow-lift">
              <div className="relative overflow-hidden rounded-[0.625rem] bg-pine">
                <Photo
                  src="/images/tanguar.webp"
                  alt="A traditional houseboat on the calm water of Tanguar Haor, Bangladesh"
                  className="h-52 w-full object-cover transition duration-700 ease-out group-hover:scale-[1.035] sm:h-60"
                  width={1200}
                  height={900}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-forest/55 via-transparent to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="card-sheen pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-2xs font-bold tracking-[0.14em] text-brand uppercase backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-pine" aria-hidden="true" />
                  Destination-first
                </span>
                <span className="absolute bottom-4 left-4 text-2xs font-bold tracking-[0.16em] text-cream/90 uppercase">
                  Start with a place
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5 sm:p-7">
                <h3 className="text-[1.65rem] leading-tight font-extrabold tracking-[-0.035em] sm:text-[1.85rem]">
                  Your trip, your way.
                </h3>
                <p className="mt-2.5 max-w-md text-[13.5px] leading-relaxed text-muted">
                  Choose where you want to go, when you want to travel, and what kind of
                  experience you’re looking for. We’ll help organize the details.
                </p>

                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {destinationFeatures.map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime-soft text-brand">
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span className="text-[12.5px] font-semibold text-ink/85">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-6">
                  <Link to="/plan-trip" className="btn btn-dark group/btn w-full sm:w-auto">
                    Start Planning
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.1} className="h-full">
            <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.25rem] bg-forest p-2.5 text-cream shadow-[0_30px_80px_-38px_rgba(18,59,50,0.75)] ring-1 ring-lime/25 transition duration-500 hover:-translate-y-1 hover:shadow-[0_40px_90px_-38px_rgba(18,59,50,0.8)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-lime/15 blur-3xl"
              />
              <div className="relative overflow-hidden rounded-[0.625rem] bg-pine">
                <Photo
                  src="/images/friends.webp"
                  alt="A group of friends with backpacks laughing together on a mountain trip"
                  className="h-52 w-full object-cover transition duration-700 ease-out group-hover:scale-[1.035] sm:h-60"
                  width={1200}
                  height={830}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-forest via-forest/35 to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="card-sheen pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-2xs font-bold tracking-[0.14em] text-on-lime uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden="true" />
                  Budget-first · Most popular
                </span>

                <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-3">
                  <div className="rounded-xl border border-white/15 bg-forest/55 px-3 py-2 backdrop-blur-md">
                    <span className="block text-2xs font-bold tracking-[0.15em] text-cream/70 uppercase">
                      Sample plan
                    </span>
                    <span className="mt-0.5 block text-[13px] font-bold tabular-nums">
                      ৳10,000 <span className="text-lime">→</span> ৳9,500
                    </span>
                  </div>
                  <span className="hidden text-2xs font-medium tracking-wide text-cream/70 sm:block">
                    Illustrative
                  </span>
                </div>
              </div>

              <div className="relative flex flex-1 flex-col p-5 sm:p-7">
                <h3 className="text-[1.65rem] leading-tight font-extrabold tracking-[-0.035em] sm:text-[1.85rem]">
                  Big adventures. Smarter budgets.
                </h3>
                <p className="mt-2.5 max-w-md text-[13.5px] leading-relaxed text-cream/75">
                  Tell us how much you want to spend. We’ll show the transport, stays, and days
                  that actually fit inside it.
                </p>

                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {budgetFeatures.map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime/15 text-lime">
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span className="text-[12.5px] font-semibold text-cream/80">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row sm:items-center">
                  <Link
                    to="/budget-planner"
                    className="btn btn-lime group/btn w-full sm:w-auto"
                  >
                    Plan Within My Budget
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <span className="text-2xs leading-relaxed font-medium text-cream/70">
                    Starts with what you can spend
                  </span>
                </div>
              </div>
            </article>
          </Reveal>
        </div>

        <Reveal delay={0.14}>
          <p className="mt-6 text-center text-[12px] text-muted">
            Not sure which one? Start with a destination — you can switch to a budget plan
            anytime.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
