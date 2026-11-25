import type { LucideIcon } from 'lucide-react'
import { ArrowRight, Map, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'

type Step = {
  title: string
  description: string
  icon: LucideIcon
}

const steps: Step[] = [
  {
    title: 'Tell us your plans',
    description:
      'Choose your destination, travel dates, number of travellers, and preferences. Or simply tell us your budget.',
    icon: SlidersHorizontal,
  },
  {
    title: 'Get your travel plan',
    description:
      'Explore transportation, accommodation, restaurants, attractions, and a complete estimated budget.',
    icon: Map,
  },
  {
    title: 'Travel with confidence',
    description:
      'Review your itinerary, adjust your expenses, and use your plan to organize your journey.',
    icon: ShieldCheck,
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="section-y bg-cream">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="How it works"
            title={
              <>
                Your journey, <span className="serif-accent text-pine">simplified.</span>
              </>
            }
            description="Three simple steps from a rough idea to a plan you can actually use."
          />
        </Reveal>

        <div className="relative mt-14 grid gap-10 lg:grid-cols-3 lg:gap-8">
          <div
            aria-hidden="true"
            className="absolute top-16 right-[16%] left-[16%] hidden border-t border-dashed border-forest/20 lg:block"
          />

          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <Reveal key={step.title} delay={index * 0.08}>
                <div className="flex flex-col items-center text-center">
                  <span className="text-[9.5px] font-extrabold tracking-[0.22em] text-pine/70 uppercase">
                    Step {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="relative z-10 mt-4 grid h-16 w-16 place-items-center rounded-full border border-line bg-white text-forest shadow-card">
                    <Icon className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl font-extrabold tracking-[-0.03em]">{step.title}</h3>
                  <p className="mt-2 max-w-[19rem] text-[13.5px] leading-relaxed text-muted">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            )
          })}
        </div>

        <Reveal delay={0.18}>
          <div className="mt-12 flex justify-center">
            <a href="#search" className="btn btn-dark group">
              Start with your dates
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
