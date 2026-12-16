import { Quote, Star } from 'lucide-react'
import { testimonials } from '../data/testimonials'
import { useLanguage } from '../context/language'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'

const [featured, ...rest] = testimonials

function Stars({ className = '' }: { className?: string }) {
  const { t } = useLanguage()
  return (
    <span
      role="img"
      aria-label={t('testi.rated5')}
      className={`inline-flex items-center gap-0.5 ${className}`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star key={index} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      ))}
    </span>
  )
}

export function Testimonials() {
  const { lang, t } = useLanguage()
  const quoteOf = (item: (typeof testimonials)[number]) =>
    lang === 'bn' && item.bnQuote ? item.bnQuote : item.quote
  const typeOf = (item: (typeof testimonials)[number]) =>
    lang === 'bn' && item.bnTravelType ? item.bnTravelType : item.travelType
  return (
    <section className="section-y border-b border-line bg-surface">
      <div className="container-x">
        <Reveal blur>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow={t('home.storiesEyebrow')}
              title={t('home.storiesTitle')}
              description={t('testi.desc')}
            />
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-canvas px-3 py-1.5 text-2xs font-bold tracking-[0.12em] text-muted uppercase ring-1 ring-line">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true" />
              {t('testi.sampleChip')}
            </span>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <Reveal className="h-full">
            <figure className="flex h-full flex-col justify-between rounded-2xl bg-forest p-7 text-cream shadow-soft sm:p-9">
              <div>
                <div className="flex items-center justify-between">
                  <Stars className="text-lime" />
                  <Quote className="h-7 w-7 text-lime/30" aria-hidden="true" />
                </div>
                <blockquote className="mt-6 text-[19px] leading-[1.6] font-medium text-cream/90 sm:text-[21px]">
                  “{quoteOf(featured)}”
                </blockquote>
              </div>
              <figcaption className="mt-8 flex items-center gap-3 border-t border-white/15 pt-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime text-[11px] font-extrabold tracking-[0.04em] text-on-lime">
                  {featured.initials}
                </span>
                <div>
                  <p className="text-[12.5px] font-bold">{featured.name}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-cream/70">
                    {typeOf(featured)}
                  </p>
                </div>
              </figcaption>
            </figure>
          </Reveal>

          <div className="grid gap-4">
            {rest.map((testimonial, index) => (
              <Reveal key={testimonial.id} delay={0.06 + index * 0.05} className="h-full">
                <figure className="flex h-full flex-col rounded-2xl border border-line bg-canvas/60 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <Stars className="text-gold" />
                    <span className="text-2xs font-semibold tracking-[0.08em] text-muted uppercase">
                      {typeOf(testimonial).split(' · ')[0]}
                    </span>
                  </div>
                  <blockquote className="mt-4 text-[13px] leading-[1.7] font-medium text-ink/85">
                    “{quoteOf(testimonial)}”
                  </blockquote>
                  <figcaption className="mt-auto flex items-center gap-2.5 border-t border-line pt-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest text-2xs font-extrabold tracking-[0.04em] text-lime">
                      {testimonial.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-bold">{testimonial.name}</p>
                      <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">
                        {typeOf(testimonial)}
                      </p>
                    </div>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.12}>
          <p className="mt-6 text-center text-[11px] font-medium text-muted">
            {t('testi.footNote')}
          </p>
        </Reveal>
      </div>
    </section>
  )
}
