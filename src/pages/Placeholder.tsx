import { ArrowLeft, ArrowRight, Construction } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/ui/Reveal'
import { usePageMeta } from '../hooks/usePageMeta'

type PlaceholderPageProps = {
  eyebrow: string
  title: ReactNode
  description: string
  phase: string
  bullets?: string[]
}

export function PlaceholderPage({
  eyebrow,
  title,
  description,
  phase,
  bullets,
}: PlaceholderPageProps) {
  usePageMeta({ title: eyebrow, description, noindex: true })

  return (
    <section className="bg-cream pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <Reveal>
          <div className="mx-auto max-w-3xl">
            <span className="eyebrow inline-flex items-center gap-2.5 text-pine">
              <span
                className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                aria-hidden="true"
              />
              {eyebrow}
            </span>
            <h1 className="mt-4 text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.02] font-extrabold tracking-[-0.045em]">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{description}</p>

            <div className="mt-8 rounded-[1.75rem] border border-line bg-white p-6 shadow-card sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full bg-lime-soft px-3 py-1.5 text-[9.5px] font-bold tracking-[0.14em] text-forest uppercase">
                <Construction className="h-3.5 w-3.5" aria-hidden="true" />
                {phase}
              </span>
              <p className="mt-4 text-[14px] leading-relaxed text-ink/80">
                This route is part of the application architecture and is intentionally not
                functional yet. It is scaffolded so navigation, layout, and routing are in place
                before the feature is built. Nothing here is presented as a working feature.
              </p>
              {bullets?.length ? (
                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-pine/40"
                        aria-hidden="true"
                      />
                      <span className="text-[12.5px] leading-relaxed text-muted">{bullet}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link to="/" className="btn btn-dark btn-sm">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to home
                </Link>
                <Link to="/#search" className="btn btn-light btn-sm">
                  Use the homepage planner
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
