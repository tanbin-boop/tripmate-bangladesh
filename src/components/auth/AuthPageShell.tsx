import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type AuthPageShellProps = {
  eyebrow: string
  title: ReactNode
  description: string
  benefits: string[]
  children: ReactNode
  footnote?: string
}

export function AuthPageShell({
  eyebrow,
  title,
  description,
  benefits,
  children,
  footnote = 'Free to use. No card required.',
}: AuthPageShellProps) {
  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <div className="grid gap-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-stretch">
          <div className="relative overflow-hidden rounded-[2rem] bg-forest p-7 text-cream shadow-soft sm:p-10">
            <div
              className="noise pointer-events-none absolute inset-0 opacity-[0.07]"
              aria-hidden="true"
            />
            <div className="relative flex h-full flex-col">
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-[12px] font-bold text-cream/70 transition hover:text-cream"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to home
              </Link>

              <div className="mt-10 lg:mt-14">
                <span className="eyebrow inline-flex items-center gap-2.5 text-lime">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                    aria-hidden="true"
                  />
                  TripMate Bangladesh
                </span>
                <h1 className="mt-4 text-[clamp(2rem,4.4vw,3.1rem)] leading-[1.02] font-extrabold tracking-[-0.045em]">
                  {title}
                </h1>
                <p className="mt-4 max-w-md text-[14px] leading-relaxed text-cream/65">
                  {description}
                </p>
              </div>

              <ul className="mt-8 grid gap-3">
                {benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-cream/75"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
                    {benefit}
                  </li>
                ))}
              </ul>

              <p className="mt-auto pt-10 text-[11px] font-medium tracking-wide text-cream/70">
                {footnote}
              </p>
            </div>
          </div>

          <div className="rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-8 lg:p-10">
            <span className="eyebrow text-accent">{eyebrow}</span>
            <div className="mt-5">{children}</div>
          </div>
        </div>
      </div>
    </section>
  )
}
