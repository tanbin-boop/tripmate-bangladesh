import { ArrowRight, CheckCircle2, Mail } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Photo } from './ui/Photo'
import { Reveal } from './ui/Reveal'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function Newsletter() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = email.trim()

    if (!trimmed) {
      setError('Add your email first.')
      return
    }

    if (!emailPattern.test(trimmed)) {
      setError('That email doesn’t look quite right.')
      return
    }

    setError('')
    setSubmitted(true)
  }

  return (
    <section id="newsletter" className="section-y bg-white" aria-labelledby="newsletter-title">
      <div className="container-x">
        <Reveal blur>
          <div className="relative isolate overflow-hidden rounded-2xl bg-forest-deep text-cream sm:rounded-[1.25rem]">
            <Photo
              src="/images/cta-coast.webp"
              alt="A quiet stretch of coastline in Bangladesh at golden hour"
              className="absolute inset-0 -z-20 h-full w-full object-cover"
              width={1600}
              height={900}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-deep via-forest-deep/90 to-forest-deep/35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep/70 via-transparent to-forest-deep/10"
            />
            <div
              aria-hidden="true"
              className="animate-aurora pointer-events-none absolute -top-24 right-[-6%] -z-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(185,231,105,0.35),transparent_65%)] blur-2xl"
            />

            <div className="relative grid gap-9 p-6 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:p-14">
              <div>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-px w-6 bg-lime/50" />
                  <span className="eyebrow text-lime">The trip notes</span>
                </div>
                <h2
                  id="newsletter-title"
                  className="mt-4 max-w-xl text-[clamp(2rem,4vw,3.15rem)] leading-[1.02] font-extrabold tracking-[-0.045em]"
                >
                  One useful email a month.{' '}
                  <span className="serif-accent text-lime">Maybe fewer.</span>
                </h2>
                <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-cream/70 sm:text-sm">
                  Trip notes on new destinations, price changes worth knowing, and the plans we’re
                  testing before they go live.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-cream/70">
                  <span>One email a month</span>
                  <span className="h-1 w-1 rounded-full bg-lime/60" aria-hidden="true" />
                  <span>No spam</span>
                  <span className="h-1 w-1 rounded-full bg-lime/60" aria-hidden="true" />
                  <span>Preview only</span>
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.07] p-4 backdrop-blur-md sm:p-5">
                <Link to="/plan-trip" className="btn btn-lime group w-full">
                  Start Planning
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <div className="my-4 flex items-center gap-3 text-2xs font-bold tracking-[0.14em] text-cream/65 uppercase">
                  <span className="h-px flex-1 bg-white/15" aria-hidden="true" />
                  Or get trip notes by email
                  <span className="h-px flex-1 bg-white/15" aria-hidden="true" />
                </div>
                {submitted ? (
                  <div className="flex flex-col items-start" role="status" aria-live="polite">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-lime text-forest">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-4 text-[15px] font-extrabold">That worked.</p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-cream/70">
                      This preview doesn’t send emails or store addresses yet. In the full
                      product, this is where the trip notes would land.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false)
                        setEmail('')
                      }}
                      className="mt-4 text-[11px] font-bold text-lime transition hover:text-cream"
                    >
                      Try another email
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <label htmlFor="newsletter-email" className="field-label text-cream/70">
                      Email address
                    </label>
                    <div
                      className={`flex items-center gap-2 rounded-xl border bg-forest-deep/45 px-3.5 py-3 transition focus-within:border-lime/60 focus-within:ring-4 focus-within:ring-lime/10 ${
                        error ? 'border-clay/70' : 'border-white/15'
                      }`}
                    >
                      <Mail className="h-4 w-4 shrink-0 text-cream/60" aria-hidden="true" />
                      <input
                        id="newsletter-email"
                        type="email"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value)
                          if (error) setError('')
                        }}
                        placeholder="you@example.com"
                        autoComplete="email"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? 'newsletter-error' : undefined}
                        className="w-full min-w-0 border-0 bg-transparent text-[14px] font-medium text-cream outline-none placeholder:text-cream/60"
                      />
                    </div>
                    {error ? (
                      <p
                        id="newsletter-error"
                        className="mt-2 text-[11px] font-medium text-danger-light"
                        role="alert"
                      >
                        {error}
                      </p>
                    ) : null}
                    <button type="submit" className="btn btn-light mt-3 w-full">
                      Join the list
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <p className="mt-3 text-center text-2xs leading-relaxed text-cream/65">
                      Preview only. No emails are sent and no address is stored.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
