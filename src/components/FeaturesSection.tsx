import type { LucideIcon } from 'lucide-react'
import {
  BedDouble,
  CalendarDays,
  Compass,
  Route,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'

type Feature = {
  title: string
  description: string
  icon: LucideIcon
}

const features: Feature[] = [
  {
    title: 'Smart route planning',
    description: 'Find suitable travel routes and compare transportation options.',
    icon: Route,
  },
  {
    title: 'Stay comparison',
    description: 'Compare accommodation options based on price, location, and facilities.',
    icon: BedDouble,
  },
  {
    title: 'Local discovery',
    description: 'Find tourist attractions, restaurants, and interesting places.',
    icon: Compass,
  },
  {
    title: 'Complete budget estimation',
    description: 'See estimated travel expenses before starting your journey.',
    icon: Wallet,
  },
  {
    title: 'Personalized itineraries',
    description: 'Organize your travel activities day by day.',
    icon: CalendarDays,
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="section-y bg-cream">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow="The toolkit"
              title={
                <>
                  Everything you need for a{' '}
                  <span className="serif-accent text-pine">better journey.</span>
                </>
              }
              description="From the first route idea to the final taka, TripMate keeps the details in one place."
            />
            <p className="hidden max-w-[13rem] text-right text-[11.5px] leading-relaxed font-medium text-muted md:block">
              Built for real trips,
              <br />
              not perfect ones.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <Reveal key={feature.title} delay={(index % 3) * 0.05} className="h-full">
                <article className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 transition duration-400 hover:-translate-y-1 hover:border-pine/25 hover:shadow-card sm:p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest/5 text-forest transition-colors duration-300 group-hover:bg-lime group-hover:text-forest">
                    <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[15.5px] font-extrabold tracking-[-0.02em]">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                    {feature.description}
                  </p>
                </article>
              </Reveal>
            )
          })}

          <Reveal delay={0.1} className="h-full sm:col-span-2 lg:col-span-1">
            <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-forest p-5 text-cream ring-1 ring-lime/20 transition duration-400 hover:-translate-y-1 sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-lime/15 blur-2xl"
              />
              <span className="relative grid h-11 w-11 place-items-center rounded-xl bg-lime text-forest">
                <Sparkles className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <h3 className="relative mt-4 text-[15.5px] font-extrabold tracking-[-0.02em]">
                AI travel assistant
              </h3>
              <p className="relative mt-1.5 text-[12.5px] leading-relaxed text-cream/60">
                Get suggestions and modify travel plans through natural-language requests.
              </p>
              <div className="relative mt-auto pt-5">
                <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-lime" aria-hidden="true" />
                  <span className="truncate text-[10.5px] font-medium text-cream/70">
                    “3 days in Sylhet under ৳8,000”
                  </span>
                </div>
                <span className="mt-2 block text-[8.5px] font-bold tracking-[0.14em] text-cream/35 uppercase">
                  Ask in plain language
                </span>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
