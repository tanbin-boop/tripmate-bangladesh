import { Quote, Star } from 'lucide-react'
import { testimonials } from '../data/testimonials'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'

export function Testimonials() {
  return (
    <section className="section-y border-b border-line bg-white">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow="Preview stories"
              title={
                <>
                  Travellers are planning{' '}
                  <span className="serif-accent text-pine">smarter.</span>
                </>
              }
              description="A few sample stories that show the kind of trip planning TripMate is being built for."
            />
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-cream px-3 py-1.5 text-[9px] font-bold tracking-[0.12em] text-muted uppercase ring-1 ring-line">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true" />
              Sample testimonials
            </span>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <Reveal key={testimonial.id} delay={index * 0.07} className="h-full">
              <figure className="flex h-full flex-col rounded-2xl border border-line bg-cream/60 p-5 transition duration-400 hover:-translate-y-1 hover:bg-white hover:shadow-card sm:p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5" aria-label="Rated 5 out of 5">
                    {Array.from({ length: 5 }).map((_, starIndex) => (
                      <Star
                        key={starIndex}
                        className="h-3.5 w-3.5 fill-lime text-lime"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <Quote className="h-6 w-6 text-pine/15" aria-hidden="true" />
                </div>

                <blockquote className="mt-5 flex-1 text-[13.5px] leading-[1.75] font-medium text-ink/85">
                  “{testimonial.quote}”
                </blockquote>

                <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-[11px] font-extrabold tracking-[0.04em] text-lime">
                    {testimonial.initials}
                  </span>
                  <div>
                    <p className="text-[12.5px] font-bold">{testimonial.name}</p>
                    <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                      {testimonial.travelType}
                    </p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.12}>
          <p className="mt-6 text-center text-[10.5px] font-medium text-muted/80">
            These are sample stories written for this frontend preview, not verified customer
            reviews.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
