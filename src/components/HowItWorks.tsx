import { ArrowRight, Compass, Wallet, Bookmark } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/language'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'

export function HowItWorks() {
  const { t } = useLanguage()

  const steps: { title: string; description: string; icon: LucideIcon }[] = [
    { title: t('steps.1.title'), description: t('steps.1.description'), icon: Compass },
    { title: t('steps.2.title'), description: t('steps.2.description'), icon: Wallet },
    { title: t('steps.3.title'), description: t('steps.3.description'), icon: Bookmark },
  ]

  return (
    <section id="how-it-works" className="section-y bg-canvas">
      <div className="container-x">
        <Reveal blur>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow={t('home.howEyebrow')}
              title={t('home.howTitle')}
              description={t('home.howDescription')}
            />
            <Link to="/plan-trip" className="btn btn-dark btn-sm group w-fit shrink-0">
              {t('newsletter.startPlanning')}
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>

        <ol className="relative mt-12 grid gap-5 md:grid-cols-3 md:gap-6">
          <span
            aria-hidden="true"
            className="absolute top-[4.4rem] right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-pine/30 to-transparent md:block"
          />
          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <li key={step.title} className="relative">
                <Reveal delay={index * 0.08} className="h-full">
                  <div className="group relative flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-line bg-surface p-6 shadow-card transition duration-500 hover:-translate-y-1 hover:border-pine/20 hover:shadow-lift sm:p-7">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-6 -right-2 text-[6rem] leading-none font-extrabold tracking-[-0.06em] text-accent/[0.06] transition-colors duration-500 group-hover:text-accent/[0.09]"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <span className="relative grid h-12 w-12 place-items-center rounded-full bg-lime-soft text-brand ring-1 ring-lime/40 transition duration-500 group-hover:bg-lime group-hover:text-on-lime">
                      <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                    </span>

                    <span className="mt-5 text-2xs font-bold tracking-[0.2em] text-accent uppercase">
                      {t('steps.label')} {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-2 text-[21px] leading-tight font-extrabold tracking-[-0.03em]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
                      {step.description}
                    </p>

                    <span className="mt-auto flex items-center gap-1 pt-5 text-[11px] font-bold tracking-[0.04em] text-accent/0 transition duration-500 group-hover:text-accent">
                      {index < steps.length - 1 ? 'Next step' : 'Save & go'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Reveal>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
