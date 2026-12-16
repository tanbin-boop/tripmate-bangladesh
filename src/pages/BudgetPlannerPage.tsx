import {
  ArrowRight,
  BedDouble,
  Bus,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  Info,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Photo } from '../components/ui/Photo'
import { Reveal } from '../components/ui/Reveal'
import { useToast } from '../components/ui/toast'
import { destinations, origins } from '../data/destinations'
import type { Destination } from '../data/destinations'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  detectStyle,
  estimateBudget,
  getBudgetSuggestions,
  stylePresets,
  travelStyleLabels,
} from '../lib/budget'
import type {
  ActivityLevel,
  BudgetCategory,
  BudgetInput,
  BudgetSuggestion,
  FoodStyle,
  StayType,
  TransportMode,
  TravelStyle,
} from '../lib/budget'

type ChoiceOption<T extends string> = {
  value: T
  label: string
}

const styleKeys = Object.keys(stylePresets) as TravelStyle[]

const transportOptions: ChoiceOption<TransportMode>[] = [
  { value: 'bus', label: 'Bus' },
  { value: 'train', label: 'Train' },
  { value: 'flight', label: 'Flight' },
]

const stayOptions: ChoiceOption<StayType>[] = [
  { value: 'hostel', label: 'Hostel' },
  { value: 'guesthouse', label: 'Guesthouse' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'resort', label: 'Resort' },
]

const foodOptions: ChoiceOption<FoodStyle>[] = [
  { value: 'local', label: 'Local' },
  { value: 'mixed', label: 'Mixed' },
  { value: 'comfort', label: 'Comfort' },
]

const activityOptions: ChoiceOption<ActivityLevel>[] = [
  { value: 'light', label: 'Light' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'full', label: 'Full' },
]

const categoryIcons: Record<BudgetCategory['id'], LucideIcon> = {
  transport: Bus,
  stay: BedDouble,
  food: UtensilsCrossed,
  local: CarFront,
  activities: Ticket,
  reserve: ShieldCheck,
}

const initialDestination = destinations[0]
const initialInput: BudgetInput = {
  destination: initialDestination,
  origin: 'Dhaka',
  travellers: 2,
  nights: 2,
  transport: 'train',
  stay: 'guesthouse',
  food: 'mixed',
  activities: 'balanced',
}
const initialEstimate = estimateBudget(initialInput)
const initialTarget = Math.ceil(initialEstimate.total / 500) * 500
const targetMin = 3000
const targetMax = 200000

function taka(value: number) {
  return `৳${value.toLocaleString('en-US')}`
}

function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: ChoiceOption<T>[]
  onChange: (value: T) => void
}) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={active}
              className={`flex-1 rounded-xl px-2.5 py-2 text-[11.5px] font-bold transition ${
                active
                  ? 'bg-forest text-cream shadow-[0_8px_20px_-14px_rgba(18,59,50,0.8)]'
                  : 'bg-canvas text-muted ring-1 ring-line hover:bg-lime-soft hover:text-brand'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Stepper({
  icon: Icon,
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  icon: LucideIcon
  label: string
  value: number
  min: number
  max: number
  suffix: string
  onChange: (value: number) => void
}) {
  return (
    <div className="field-shell">
      <span className="field-label">{label}</span>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
          <span className="text-[15px] font-extrabold tabular-nums">{value}</span>
          <span className="text-[10.5px] font-medium text-muted">{suffix}</span>
        </span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(Math.max(min, value - 1))}
            disabled={value <= min}
            aria-label={`Decrease ${label}`}
            className="grid h-7 w-7 place-items-center rounded-lg bg-canvas text-muted ring-1 ring-line transition hover:bg-lime-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChange(Math.min(max, value + 1))}
            disabled={value >= max}
            aria-label={`Increase ${label}`}
            className="grid h-7 w-7 place-items-center rounded-lg bg-forest text-cream transition hover:bg-pine disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>
  )
}

export function BudgetPlannerPage() {
  usePageMeta({
    title: 'Trip budget planner',
    description:
      'Estimate transport, stay, food, and activity costs in Bangladeshi taka. Compare Budget, Comfort, and Premium travel styles.',
    path: '/budget-planner',
  })

  const { notify } = useToast()
  const [destinationId, setDestinationId] = useState(initialDestination.id)
  const [origin, setOrigin] = useState('Dhaka')
  const [travellers, setTravellers] = useState(2)
  const [nights, setNights] = useState(2)
  const [transport, setTransport] = useState<TransportMode>('train')
  const [stay, setStay] = useState<StayType>('guesthouse')
  const [food, setFood] = useState<FoodStyle>('mixed')
  const [activities, setActivities] = useState<ActivityLevel>('balanced')
  const [targetBudget, setTargetBudget] = useState(initialTarget)

  const destination: Destination =
    destinations.find((item) => item.id === destinationId) ?? initialDestination

  const input: BudgetInput = {
    destination,
    origin,
    travellers,
    nights,
    transport,
    stay,
    food,
    activities,
  }

  const estimate = estimateBudget(input)
  const suggestions = getBudgetSuggestions(input)
  const style = detectStyle(input)
  const difference = targetBudget - estimate.total
  const withinBudget = difference >= 0
  const fitPercent = Math.min(
    100,
    Math.round((estimate.total / Math.max(targetBudget, 1)) * 100),
  )
  const targetPercent = ((targetBudget - targetMin) / (targetMax - targetMin)) * 100

  const styleTotals = styleKeys.map((styleKey) => {
    const styleEstimate = estimateBudget({ ...input, ...stylePresets[styleKey] })
    return { styleKey, total: styleEstimate.total, perPerson: styleEstimate.perPerson }
  })

  function applyPreset(nextStyle: TravelStyle) {
    const preset = stylePresets[nextStyle]
    setTransport(preset.transport)
    setStay(preset.stay)
    setFood(preset.food)
    setActivities(preset.activities)
    notify(`${travelStyleLabels[nextStyle]} style applied.`)
  }

  function applySuggestion(suggestion: BudgetSuggestion) {
    if (!suggestion.apply) return
    if (suggestion.apply.transport) setTransport(suggestion.apply.transport)
    if (suggestion.apply.stay) setStay(suggestion.apply.stay)
    if (suggestion.apply.food) setFood(suggestion.apply.food)
    if (suggestion.apply.activities) setActivities(suggestion.apply.activities)
    if (typeof suggestion.apply.nights === 'number') setNights(suggestion.apply.nights)
    notify(`${suggestion.title} applied — about ${taka(suggestion.saving)} saved.`)
  }

  function reset() {
    setDestinationId(initialDestination.id)
    setOrigin('Dhaka')
    setTravellers(2)
    setNights(2)
    setTransport('train')
    setStay('guesthouse')
    setFood('mixed')
    setActivities('balanced')
    setTargetBudget(initialTarget)
    notify('Budget planner reset to the sample trip.')
  }

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                  aria-hidden="true"
                />
                Budget planner
              </span>
              <h1 className="mt-4 max-w-3xl text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
                Big adventures,{' '}
                <span className="serif-accent text-accent">smarter budgets.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
                Set what you can spend, then adjust transport, stays, food, and activities.
                Every change updates the estimate live — reserve included.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/destinations" className="btn btn-light btn-sm">
                Browse destinations
              </Link>
              <Link to="/saved" className="btn btn-dark btn-sm">
                Saved trips
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
          <Reveal>
            <div className="rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="eyebrow text-accent">Your inputs</span>
                  <h2 className="mt-2 text-[1.45rem] font-extrabold tracking-[-0.03em]">
                    Build your estimate.
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1.5 text-2xs font-bold text-muted ring-1 ring-line transition hover:text-ink"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="field-shell relative block">
                  <span className="field-label">Destination</span>
                  <select
                    value={destinationId}
                    onChange={(event) => setDestinationId(event.target.value)}
                    className="field-control pr-6"
                  >
                    {destinations.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 bottom-3 h-4 w-4 text-muted"
                    aria-hidden="true"
                  />
                </label>

                <label className="field-shell relative block">
                  <span className="field-label">Leaving from</span>
                  <select
                    value={origin}
                    onChange={(event) => setOrigin(event.target.value)}
                    className="field-control pr-6"
                  >
                    {origins.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 bottom-3 h-4 w-4 text-muted"
                    aria-hidden="true"
                  />
                </label>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Stepper
                  icon={Users}
                  label="Travellers"
                  value={travellers}
                  min={1}
                  max={12}
                  suffix={travellers === 1 ? 'person' : 'people'}
                  onChange={setTravellers}
                />
                <Stepper
                  icon={CalendarDays}
                  label="Nights"
                  value={nights}
                  min={1}
                  max={14}
                  suffix={nights === 1 ? 'night' : 'nights'}
                  onChange={setNights}
                />
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="field-label mb-0">Travel style</span>
                  <span className="rounded-full bg-canvas px-2 py-0.5 text-2xs font-bold tracking-[0.12em] text-muted uppercase ring-1 ring-line">
                    {style === 'custom' ? 'Custom mix' : `${travelStyleLabels[style]} preset`}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {styleKeys.map((styleKey) => {
                    const active = style === styleKey
                    return (
                      <button
                        key={styleKey}
                        type="button"
                        onClick={() => applyPreset(styleKey)}
                        aria-pressed={active}
                        className={`rounded-xl px-3 py-2 text-[11.5px] font-bold transition ${
                          active
                            ? 'bg-forest text-cream shadow-[0_8px_20px_-14px_rgba(18,59,50,0.8)]'
                            : 'bg-canvas text-muted ring-1 ring-line hover:bg-lime-soft hover:text-brand'
                        }`}
                      >
                        {travelStyleLabels[styleKey]}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <ChoiceGroup
                  label="Transport"
                  value={transport}
                  options={transportOptions}
                  onChange={setTransport}
                />
                <ChoiceGroup label="Stay" value={stay} options={stayOptions} onChange={setStay} />
                <ChoiceGroup label="Food" value={food} options={foodOptions} onChange={setFood} />
                <ChoiceGroup
                  label="Activities"
                  value={activities}
                  options={activityOptions}
                  onChange={setActivities}
                />
              </div>

              <div className="mt-4 rounded-2xl bg-canvas p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="field-label mb-0 flex items-center gap-1.5">
                      <Wallet className="h-3 w-3" aria-hidden="true" />
                      Your target budget
                    </span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-[1.5rem] leading-none font-extrabold tracking-[-0.04em] tabular-nums">
                        {taka(targetBudget)}
                      </span>
                      <span className="text-[10px] font-medium text-muted">
                        for {travellers} {travellers === 1 ? 'person' : 'people'}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-2xs font-extrabold ${
                      withinBudget ? 'bg-lime-soft text-brand' : 'bg-clay/10 text-clay'
                    }`}
                  >
                    {withinBudget ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                    {withinBudget ? 'Fits' : 'Over'}
                  </span>
                </div>

                <input
                  type="range"
                  min={targetMin}
                  max={targetMax}
                  step={500}
                  value={targetBudget}
                  onChange={(event) => setTargetBudget(Number(event.target.value))}
                  aria-label="Target trip budget in taka"
                  aria-valuetext={`${taka(targetBudget)} target budget`}
                  className="budget-range mt-4"
                  style={{ '--pct': `${targetPercent}%` } as CSSProperties}
                />
                <div className="mt-2 flex items-center justify-between text-2xs font-semibold text-muted tabular-nums">
                  <span>{taka(targetMin)}</span>
                  <span>{taka(targetMax)}</span>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.06}>
            <div className="lg:sticky lg:top-28">
              <div className="rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-6">
                <div className="flex items-start gap-3">
                  <Photo
                    src={destination.image}
                    alt={destination.imageAlt}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-line"
                    width={240}
                    height={240}
                  />
                  <div className="min-w-0">
                    <p className="text-[15px] font-extrabold tracking-[-0.02em]">
                      {destination.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-muted">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{destination.location}</span>
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {travellers} {travellers === 1 ? 'traveller' : 'travellers'} · {nights}{' '}
                      {nights === 1 ? 'night' : 'nights'} · from {origin}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl bg-canvas p-4">
                  <span className="field-label">Estimated total</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[2rem] leading-none font-extrabold tracking-[-0.05em] tabular-nums">
                      {taka(estimate.total)}
                    </span>
                    <span className="text-[10.5px] font-medium text-muted">
                      for {travellers} {travellers === 1 ? 'person' : 'people'}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line">
                      <span className="block text-2xs font-bold tracking-[0.12em] text-muted uppercase">
                        Per person
                      </span>
                      <span className="mt-0.5 block text-[13px] font-extrabold tabular-nums">
                        {taka(estimate.perPerson)}
                      </span>
                    </div>
                    <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line">
                      <span className="block text-2xs font-bold tracking-[0.12em] text-muted uppercase">
                        Per day
                      </span>
                      <span className="mt-0.5 block text-[13px] font-extrabold tabular-nums">
                        {taka(estimate.perDay)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between gap-3 text-[10.5px] font-semibold">
                    <span className={withinBudget ? 'text-accent' : 'text-clay'}>
                      {difference === 0
                        ? 'Right on target'
                        : withinBudget
                          ? `Within budget by ${taka(difference)}`
                          : `Over budget by ${taka(Math.abs(difference))}`}
                    </span>
                    <span className="text-muted">{fitPercent}% of target</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                        withinBudget ? 'bg-lime' : 'bg-clay'
                      }`}
                      style={{ width: `${fitPercent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {estimate.categories.map((category) => {
                    const Icon = categoryIcons[category.id]
                    const width = estimate.total > 0 ? (category.amount / estimate.total) * 100 : 0
                    return (
                      <div key={category.id}>
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-2.5 text-[11.5px] font-medium text-muted">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                            <span className="truncate">{category.label}</span>
                          </span>
                          <span className="shrink-0 text-[12px] font-bold tabular-nums">
                            {taka(category.amount)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                          <div
                            className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                              category.id === 'reserve' ? 'bg-lime' : 'bg-forest/85'
                            }`}
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                <Link
                  to={`/plan-trip?destination=${encodeURIComponent(destination.name)}`}
                  className="btn btn-dark group mt-5 w-full"
                >
                  Use this destination in a trip
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>

                <p className="mt-3 flex items-start gap-1.5 text-2xs leading-relaxed text-muted">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  Sample prices, not a live quote. Includes a 5% emergency reserve. Peak
                  weekends and holidays usually cost more.
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
            <div className="rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="eyebrow text-accent">Ways to save</span>
                  <h2 className="mt-2 text-[1.35rem] font-extrabold tracking-[-0.03em]">
                    Small changes, real savings.
                  </h2>
                </div>
                <Sparkles className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              </div>

              {suggestions.length > 0 ? (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {suggestions.map((suggestion) => (
                    <div
                      key={suggestion.id}
                      className="rounded-2xl border border-line bg-canvas p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12px] leading-snug font-bold">{suggestion.title}</p>
                        <span className="shrink-0 rounded-full bg-lime-soft px-2 py-0.5 text-2xs font-extrabold text-brand tabular-nums">
                          Save {taka(suggestion.saving)}
                        </span>
                      </div>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                        {suggestion.detail}
                      </p>
                      <button
                        type="button"
                        onClick={() => applySuggestion(suggestion)}
                        className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-bold text-accent transition hover:text-brand"
                      >
                        Apply this
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-2xl bg-canvas p-4 text-[12px] leading-relaxed text-muted">
                  You’re already on the leanest setup in this estimate. Try another destination
                  or add a night to see more options.
                </p>
              )}
            </div>

            <div className="rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-6">
              <span className="eyebrow text-accent">Compare styles</span>
              <h2 className="mt-2 text-[1.35rem] font-extrabold tracking-[-0.03em]">
                Budget, comfort, or premium?
              </h2>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Switch the whole plan with one tap. Prices are for {travellers}{' '}
                {travellers === 1 ? 'person' : 'people'} and {nights}{' '}
                {nights === 1 ? 'night' : 'nights'}.
              </p>

              <div className="mt-4 grid gap-2.5">
                {styleTotals.map(({ styleKey, total, perPerson }) => {
                  const active = style === styleKey
                  return (
                    <button
                      key={styleKey}
                      type="button"
                      onClick={() => applyPreset(styleKey)}
                      aria-pressed={active}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-pine bg-forest text-cream'
                          : 'border-line bg-canvas hover:border-pine/40'
                      }`}
                    >
                      <span>
                        <span
                          className={`block text-2xs font-bold tracking-[0.14em] uppercase ${
                            active ? 'text-lime' : 'text-muted'
                          }`}
                        >
                          {travelStyleLabels[styleKey]}
                        </span>
                        <span
                          className={`mt-0.5 block text-[10.5px] ${
                            active ? 'text-cream/75' : 'text-muted'
                          }`}
                        >
                          {taka(perPerson)} per person
                        </span>
                      </span>
                      <span
                        className={`text-[15px] font-extrabold tabular-nums ${
                          active ? 'text-cream' : 'text-ink'
                        }`}
                      >
                        {taka(total)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
