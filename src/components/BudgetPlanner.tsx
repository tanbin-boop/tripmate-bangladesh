import {
  BedDouble,
  Bus,
  CarFront,
  Check,
  Info,
  RotateCcw,
  ShieldCheck,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import { useRef, useState } from 'react'
import { Photo } from './ui/Photo'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'

const budgetRows = [
  { label: 'Transportation', base: 3000, icon: Bus },
  { label: 'Accommodation', base: 2500, icon: BedDouble },
  { label: 'Food', base: 2000, icon: UtensilsCrossed },
  { label: 'Local transportation', base: 800, icon: CarFront },
  { label: 'Activities', base: 700, icon: Ticket },
  { label: 'Emergency reserve', base: 500, icon: ShieldCheck },
]

const featurePoints = [
  'Smart expense allocation',
  'Affordable travel recommendations',
  'Accommodation comparisons',
  'Per-person cost estimates',
]

function taka(value: number) {
  return `৳${value.toLocaleString('en-US')}`
}

export function BudgetPlanner() {
  const [budget, setBudget] = useState(10000)
  const sliderRef = useRef<HTMLInputElement>(null)

  const scale = budget / 10000
  const rows = budgetRows.map((row) => ({
    ...row,
    amount: Math.round((row.base * scale) / 50) * 50,
  }))
  const total = rows.reduce((sum, row) => sum + row.amount, 0)
  const remaining = budget - total
  const sliderPercent = ((budget - 3000) / (30000 - 3000)) * 100

  return (
    <section id="budget" className="section-y border-y border-line bg-white">
      <div className="container-x grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
        <Reveal>
          <SectionHeading
            eyebrow="Budget-first planning"
            title={
              <>
                Your budget shouldn’t limit your{' '}
                <span className="serif-accent text-pine">adventures.</span>
              </>
            }
            description="Whether you have ৳3,000 or ৳30,000, find a travel plan that makes the most of your money."
          />

          <ul className="mt-7 grid gap-3 sm:grid-cols-2">
            {featurePoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime-soft text-forest">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="text-[13px] leading-snug font-semibold text-ink/85">{point}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => sliderRef.current?.focus()}
              className="btn btn-dark group"
            >
              Try Budget Planner
              <span
                className="grid h-5 w-5 place-items-center rounded-full bg-lime text-forest transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            </button>
            <span className="text-[11px] leading-relaxed font-medium text-muted">
              Drag the budget slider to see how the split changes.
            </span>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="relative mx-auto w-full max-w-[520px]">
            <div
              aria-hidden="true"
              className="absolute -inset-5 rounded-[2.6rem] bg-lime/20 blur-2xl"
            />
            <div className="relative overflow-hidden rounded-[1.9rem] border border-line bg-white p-4 shadow-soft sm:p-6">
              <div
                aria-hidden="true"
                className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-lime to-transparent"
              />

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Photo
                    src="/images/coxs-thumb.jpg"
                    alt=""
                    className="h-12 w-12 rounded-xl object-cover ring-1 ring-line"
                    width={240}
                    height={240}
                  />
                  <div>
                    <p className="text-[15px] font-extrabold tracking-[-0.02em]">Cox’s Bazar</p>
                    <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                      2 days, 1 night · 2 travellers
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-1 text-[8.5px] font-bold tracking-[0.11em] text-muted uppercase ring-1 ring-line">
                  <Info className="h-2.5 w-2.5" aria-hidden="true" />
                  Illustrative budget preview
                </span>
              </div>

              <div className="mt-5 rounded-2xl bg-cream p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold tracking-[0.13em] text-muted uppercase">
                      Available budget
                    </span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-[1.7rem] leading-none font-extrabold tracking-[-0.045em] tabular-nums">
                        {taka(budget)}
                      </span>
                      <span className="text-[10.5px] font-medium text-muted">for 2 people</span>
                    </div>
                  </div>
                  {budget !== 10000 ? (
                    <button
                      type="button"
                      onClick={() => setBudget(10000)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-[9.5px] font-bold text-muted ring-1 ring-line transition hover:text-ink"
                    >
                      <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                      Reset
                    </button>
                  ) : null}
                </div>

                <input
                  ref={sliderRef}
                  type="range"
                  min={3000}
                  max={30000}
                  step={500}
                  value={budget}
                  onChange={(event) => setBudget(Number(event.target.value))}
                  aria-label="Available trip budget in taka"
                  aria-valuetext={`${taka(budget)} available budget`}
                  className="budget-range mt-4"
                  style={{ '--pct': `${sliderPercent}%` } as CSSProperties}
                />
                <div className="mt-2 flex items-center justify-between text-[9.5px] font-semibold text-muted/70 tabular-nums">
                  <span>৳3,000</span>
                  <span>৳30,000</span>
                </div>
              </div>

              <div className="mt-5 space-y-3.5">
                {rows.map((row) => {
                  const Icon = row.icon
                  const width = total > 0 ? (row.amount / total) * 100 : 0
                  return (
                    <div key={row.label}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2.5 text-[11.5px] font-medium text-muted">
                          <Icon className="h-3.5 w-3.5 shrink-0 text-pine" aria-hidden="true" />
                          <span className="truncate">{row.label}</span>
                        </span>
                        <span className="shrink-0 text-[12px] font-bold tabular-nums">
                          {taka(row.amount)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                        <div
                          className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                            row.label === 'Emergency reserve' ? 'bg-lime' : 'bg-forest/85'
                          }`}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                <div>
                  <span className="text-[9.5px] font-bold tracking-[0.13em] text-muted uppercase">
                    Total estimated cost
                  </span>
                  <div className="mt-0.5 text-[1.4rem] leading-none font-extrabold tracking-[-0.04em] tabular-nums">
                    {taka(total)}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[9.5px] font-bold tracking-[0.13em] text-muted uppercase">
                    Remaining budget
                  </span>
                  <div className="mt-1 inline-flex rounded-full bg-lime-soft px-3 py-1 text-[12.5px] font-extrabold text-forest tabular-nums">
                    {taka(remaining)}
                  </div>
                </div>
              </div>

              <p className="mt-3.5 text-[9.5px] leading-relaxed text-muted/80">
                Illustrative sample prices, not a live quote. Allocations adjust with your
                budget so the figures always add up.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
