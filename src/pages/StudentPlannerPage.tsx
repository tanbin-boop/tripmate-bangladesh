import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Minus,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Reveal } from '../components/ui/Reveal'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import { useAuthModal } from '../context/auth-modal'
import { useLanguage } from '../context/language'
import type { TranslationKey } from '../lib/locales/en'
import { destinations, origins } from '../data/destinations'
import { usePageMeta } from '../hooks/usePageMeta'
import { fetchPublicGuides } from '../lib/guideDirectory'
import type { PublicGuide } from '../lib/guideDirectory'
import { formatBdt, fetchPublicGuideServices } from '../lib/guideServices'
import type { GuideService } from '../lib/guideServices'
import {
  fetchMyPriceSubmissions,
  fetchRoutePrices,
  submitPriceRecord,
  validatePriceInput,
} from '../lib/prices'
import type {
  PriceCategory,
  PriceFormInput,
  PriceRecord,
  PriceTier,
} from '../lib/prices'
import {
  optimizeStudentBudget,
  type OptimizerSuggestion,
  type PlanLine,
  type RankReasonCode,
  type StudentOptimizerResult,
  type StudentPlan,
} from '../lib/studentOptimizer'
import { saveStudentPlan } from '../lib/trips'

const CATEGORY_LABEL_KEYS: Partial<Record<PriceCategory, TranslationKey>> = {
  transport: 'cat.transport',
  accommodation: 'cat.stay',
  food: 'cat.food',
  local_transport: 'cat.local',
  activities: 'cat.activities',
  attractions: 'cat.activities',
  guide_service: 'stu.guideCategory',
}

const TIER_LABEL_KEYS: Record<PriceTier, TranslationKey> = {
  verified: 'price.tierVerified',
  stale: 'price.tierStale',
  estimated: 'price.tierEstimated',
  sample: 'price.tierSample',
}

const TIER_STYLES: Record<PriceTier, string> = {
  verified: 'bg-lime-soft text-brand',
  stale: 'bg-warning-soft text-warning',
  estimated: 'bg-canvas text-muted ring-1 ring-line',
  sample: 'bg-surface text-muted ring-1 ring-line',
}

function taka(value: number) {
  return `৳${value.toLocaleString('en-US')}`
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
  icon: typeof Users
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

export function StudentPlannerPage() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const { openAuth } = useAuthModal()
  const { notify } = useToast()
  const navigate = useNavigate()

  usePageMeta({ title: t('stu.metaTitle'), description: t('stu.metaDesc'), path: '/student-planner' })

  const [origin, setOrigin] = useState<string>('Dhaka')
  const [destinationSlug, setDestinationSlug] = useState<string>(destinations[0]?.id ?? '')
  const [budget, setBudget] = useState(8000)
  const [travellers, setTravellers] = useState(3)
  const [nights, setNights] = useState(2)
  const [reservePct, setReservePct] = useState(10)
  const [transportPref, setTransportPref] = useState('')
  const [stayPref, setStayPref] = useState('')
  const [includeActivities, setIncludeActivities] = useState(true)
  const [guides, setGuides] = useState<PublicGuide[]>([])
  const [guideId, setGuideId] = useState('')
  const [result, setResult] = useState<StudentOptimizerResult | null>(null)
  const [loadError, setLoadError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    fetchPublicGuides().then((fetched) => {
      if (active) setGuides(fetched.data)
    })
    return () => {
      active = false
    }
  }, [])

  const [subForm, setSubForm] = useState<PriceFormInput>({
    category: 'transport',
    subcategory: '',
    origin: 'Dhaka',
    destinationSlug: '',
    providerName: '',
    title: '',
    amountBdt: '',
    unit: 'per_person',
    peopleCovered: '1',
    typicalHours: '',
    comfortLevel: '',
    sourceType: 'community',
    sourceName: '',
    sourceRef: '',
    expiresAt: '',
  })
  const [subError, setSubError] = useState('')
  const [subSubmitting, setSubSubmitting] = useState(false)
  const [mySubmissions, setMySubmissions] = useState<PriceRecord[]>([])

  useEffect(() => {
    if (!user) return
    let active = true
    void (async () => {
      const result = await fetchMyPriceSubmissions(user.id)
      if (active) setMySubmissions(result.data)
    })()
    return () => {
      active = false
    }
  }, [user])

  function updateSubField(key: keyof PriceFormInput, value: string) {
    setSubForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmitPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    const validationError = validatePriceInput(subForm)
    if (validationError) {
      setSubError(validationError)
      return
    }
    setSubSubmitting(true)
    setSubError('')
    const result = await submitPriceRecord(
      { ...subForm, destinationSlug: subForm.destinationSlug || destinationSlug },
      user.id,
    )
    setSubSubmitting(false)
    if (result.error) {
      setSubError(result.error)
      return
    }
    notify(t('sub.thanks'))
    setSubForm((current) => ({ ...current, title: '', amountBdt: '', sourceName: '', sourceRef: '' }))
    const refreshed = await fetchMyPriceSubmissions(user.id)
    setMySubmissions(refreshed.data)
  }

  const destinationName =
    destinations.find((d) => d.id === destinationSlug)?.name ?? destinationSlug

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGenerating(true)
    setLoadError('')

    const [priceResult, servicesResult] = await Promise.all([
      fetchRoutePrices(destinationSlug),
      guideId
        ? fetchPublicGuideServices(guideId)
        : Promise.resolve({ data: [] as GuideService[], error: null }),
    ])

    setGenerating(false)

    if (priceResult.error) {
      setResult(null)
      setLoadError(t('stu.loadError'))
      return
    }

    const optimizerResult = optimizeStudentBudget(
      {
        origin,
        destinationSlug,
        totalBudgetBdt: budget,
        travellers,
        nights,
        reservePct: reservePct / 100,
        preferences: {
          transportSubcategory: transportPref || undefined,
          staySubcategory: stayPref || undefined,
          includeActivities,
          includeGuide: Boolean(guideId),
        },
      },
      priceResult.data,
      servicesResult.data,
    )
    setResult(optimizerResult)
  }

  async function handleSave(plan: StudentPlan) {
    if (!user) {
      notify(t('stu.signInToSave'))
      openAuth('signup')
      return
    }
    setSaving(true)
    const saved = await saveStudentPlan(user.id, {
      origin,
      destinationSlug,
      destinationName,
      travellers,
      plan,
    })
    setSaving(false)
    if (saved.error || !saved.tripId) {
      notify(saved.error ?? t('stu.loadError'))
      return
    }
    notify(t('stu.savedToast'))
    navigate(`/trip/${saved.tripId}`)
  }

  function tierPill(tier: PriceTier) {
    return (
      <span
        className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] uppercase ${TIER_STYLES[tier]}`}
      >
        {t(TIER_LABEL_KEYS[tier])}
      </span>
    )
  }

  function planLines(plan: StudentPlan): PlanLine[] {
    return [
      plan.transport,
      plan.stay,
      ...(plan.food ? [plan.food] : []),
      ...(plan.local ? [plan.local] : []),
      ...plan.activities,
      ...(plan.guide ? [plan.guide] : []),
    ]
  }

  function categoryLabel(line: PlanLine): string {
    const key = CATEGORY_LABEL_KEYS[line.category]
    return key ? t(key) : line.title
  }

  function categoryText(category: PriceCategory): string {
    const key = CATEGORY_LABEL_KEYS[category]
    return key ? t(key) : category
  }

  function rankReasonText(code: RankReasonCode): string {
    switch (code) {
      case 'cheapest':
        return t('stu.rankCheapest')
      case 'best-balance':
        return t('stu.rankBestBalance')
      case 'alternative':
        return t('stu.rankAlternative')
    }
  }

  function suggestionText(suggestion: OptimizerSuggestion): string {
    switch (suggestion.code) {
      case 'invalid-budget':
        return t('stu.reasonInvalid')
      case 'missing-data':
        return t('stu.suggestMissingTpl').replace(
          '{categories}',
          suggestion.categories.map(categoryText).join(', '),
        )
      case 'reduce-nights':
        return suggestion.nights === 1
          ? t('stu.suggestReduceOneNight')
          : t('stu.suggestReduceNightsTpl').replace('{nights}', String(suggestion.nights))
      case 'cheapest-stay':
        return t('stu.suggestCheapestStayTpl').replace('{title}', suggestion.title)
      case 'drop-activities':
        return t('stu.suggestDropActivities')
      case 'raise-budget':
        return t('stu.suggestRaiseBudgetTpl')
          .replace('{amount}', formatBdt(suggestion.amountBdt))
          .replace('{pct}', String(suggestion.reservePctPoints))
    }
  }

  function planCard(plan: StudentPlan, heading: string, isBest: boolean) {
    const tiers = planLines(plan).map((line) => line.tier)
    return (
      <article
        key={`${plan.transport.recordId}-${plan.stay.recordId}-${heading}`}
        className={`rounded-[1.5rem] border bg-surface p-5 shadow-card sm:p-6 ${
          isBest ? 'border-accent' : 'border-line'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-extrabold tracking-[-0.03em]">{heading}</h3>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{rankReasonText(plan.rankReasonCode)}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleSave(plan)}
            disabled={saving}
            className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t('stu.savePlan')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-4 divide-y divide-line">
          {planLines(plan).map((line) => (
            <li key={`${line.recordId}-${line.category}-${line.title}`} className="flex items-start justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
                  {categoryLabel(line)}
                </p>
                <p className="mt-0.5 truncate text-[13px] font-semibold">{line.title}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5">
                  {tierPill(line.tier)}
                  {line.sourceName ? (
                    <span className="text-[10px] text-muted">{line.sourceName}</span>
                  ) : null}
                  {line.lastVerifiedAt ? (
                    <span className="text-[10px] text-muted">
                      {new Date(line.lastVerifiedAt).toLocaleDateString('en-GB')}
                    </span>
                  ) : null}
                </p>
              </div>
              <span className="shrink-0 text-[13.5px] font-extrabold tabular-nums">
                {formatBdt(line.lineCost)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[12px] sm:grid-cols-4">
          <div>
            <p className="font-bold tracking-[0.1em] text-muted uppercase">{t('trip.estimatedTotal')}</p>
            <p className="mt-1 text-[15px] font-extrabold tabular-nums">{formatBdt(plan.totalCost)}</p>
          </div>
          <div>
            <p className="font-bold tracking-[0.1em] text-muted uppercase">{t('trip.perTraveller')}</p>
            <p className="mt-1 text-[15px] font-extrabold tabular-nums">{formatBdt(plan.perPerson)}</p>
          </div>
          <div>
            <p className="font-bold tracking-[0.1em] text-muted uppercase">{t('cat.reserve')}</p>
            <p className="mt-1 text-[15px] font-extrabold tabular-nums">{formatBdt(plan.reserveBdt)}</p>
          </div>
          <div>
            <p className="font-bold tracking-[0.1em] text-muted uppercase">{t('bp2.remaining')}</p>
            <p className="mt-1 text-[15px] font-extrabold tabular-nums">{formatBdt(plan.remainingBdt)}</p>
          </div>
        </div>
        {tiers.includes('sample') ? (
          <p className="mt-3 rounded-xl bg-canvas px-3 py-2 text-[11px] leading-relaxed text-muted">
            {t('stu.sampleWarn')}
          </p>
        ) : null}
        {tiers.includes('stale') ? (
          <p className="mt-3 rounded-xl bg-warning-soft px-3 py-2 text-[11px] leading-relaxed text-warning">
            {t('stu.staleWarn')}
          </p>
        ) : null}
      </article>
    )
  }

  const missingSuggestion =
    result?.feasible === false
      ? result.suggestions.find((suggestion) => suggestion.code === 'missing-data')
      : undefined

  return (
    <section className="bg-canvas pt-28 pb-20 md:pt-32 md:pb-28">
      <div className="container-x">
        <Reveal>
          <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25" aria-hidden="true" />
            {t('stu.metaTitle')}
          </span>
          <h1 className="mt-4 max-w-3xl text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            {t('stu.titleStart')}{' '}
            <span className="serif-accent text-accent">{t('stu.titleAccent')}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-muted">{t('stu.intro')}</p>
        </Reveal>

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          <Reveal>
            <form
              onSubmit={handleGenerate}
              className="rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="stu-origin" className="field-label">{t('search.origin')}</label>
                  <select
                    id="stu-origin"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="field-control mt-1.5"
                  >
                    {origins.map((place) => (
                      <option key={place} value={place}>{place}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="stu-destination" className="field-label">{t('search.destination')}</label>
                  <select
                    id="stu-destination"
                    value={destinationSlug}
                    onChange={(e) => setDestinationSlug(e.target.value)}
                    className="field-control mt-1.5"
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="stu-budget" className="field-label">{t('stu.budget')}</label>
                    <span className="text-[15px] font-extrabold tabular-nums">{taka(budget)}</span>
                  </div>
                  <input
                    id="stu-budget"
                    type="range"
                    min={1000}
                    max={200000}
                    step={500}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    aria-valuetext={taka(budget)}
                    className="budget-range mt-3 w-full"
                  />
                </div>

                <Stepper
                  icon={Users}
                  label={t('trip.travellers')}
                  value={travellers}
                  min={1}
                  max={12}
                  suffix={t(travellers === 1 ? 'trip.person' : 'trip.people')}
                  onChange={setTravellers}
                />
                <Stepper
                  icon={CalendarDays}
                  label={t('bp.nights')}
                  value={nights}
                  min={0}
                  max={14}
                  suffix={t(nights === 1 ? 'bp.nightOne' : 'bp.nightMany')}
                  onChange={setNights}
                />

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="stu-reserve" className="field-label inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      {t('cat.reserve')}
                    </label>
                    <span className="text-[13px] font-extrabold tabular-nums">{reservePct}%</span>
                  </div>
                  <input
                    id="stu-reserve"
                    type="range"
                    min={0}
                    max={30}
                    step={5}
                    value={reservePct}
                    onChange={(e) => setReservePct(Number(e.target.value))}
                    aria-valuetext={`${reservePct}%`}
                    className="budget-range mt-3 w-full"
                  />
                  <p className="mt-1.5 text-[11px] text-muted">
                    {t('stu.reserveHint').replace('{pct}', `${reservePct}`)}
                  </p>
                </div>

                <div>
                  <label htmlFor="stu-transport-pref" className="field-label">{t('stu.transportPref')}</label>
                  <select
                    id="stu-transport-pref"
                    value={transportPref}
                    onChange={(e) => setTransportPref(e.target.value)}
                    className="field-control mt-1.5"
                  >
                    <option value="">{t('stu.any')}</option>
                    <option value="bus">Bus</option>
                    <option value="train">Train</option>
                    <option value="launch">Launch</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="stu-stay-pref" className="field-label">{t('stu.stayPref')}</label>
                  <select
                    id="stu-stay-pref"
                    value={stayPref}
                    onChange={(e) => setStayPref(e.target.value)}
                    className="field-control mt-1.5"
                  >
                    <option value="">{t('stu.any')}</option>
                    <option value="hostel">Hostel</option>
                    <option value="guesthouse">Guesthouse</option>
                    <option value="hotel">Hotel</option>
                    <option value="resort">Resort</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="stu-guide" className="field-label">{t('stu.guide')}</label>
                  <select
                    id="stu-guide"
                    value={guideId}
                    onChange={(e) => setGuideId(e.target.value)}
                    className="field-control mt-1.5"
                  >
                    <option value="">{t('stu.guideNone')}</option>
                    {guides.map((guide) => (
                      <option key={guide.id} value={guide.id}>
                        {guide.display_name}
                        {guide.starting_price_bdt != null ? ` — from ${formatBdt(guide.starting_price_bdt)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2.5 self-end pb-2 text-[13px] font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={includeActivities}
                    onChange={(e) => setIncludeActivities(e.target.checked)}
                    className="h-4 w-4"
                  />
                  {t('stu.activities')}
                </label>
              </div>

              {loadError ? (
                <p role="alert" className="mt-4 rounded-2xl bg-clay/10 px-4 py-3 text-[12.5px] text-clay">
                  {loadError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={generating}
                className="btn btn-dark btn-sm mt-5 w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {generating ? t('stu.generating') : t('stu.generate')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </Reveal>

          <div className="grid gap-5">
            {result?.feasible ? (
              <>
                {planCard(result.plan, t('stu.bestPlan'), true)}
                {result.alternatives.map((plan) => planCard(plan, t('stu.alternative'), false))}
              </>
            ) : result ? (
              <div className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
                <p className="inline-flex items-center gap-2 text-[15px] font-extrabold text-clay">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  {t('stu.noPlanTitle')}
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  {result.reason === 'invalid-budget'
                    ? t('stu.reasonInvalid')
                    : result.reason === 'missing-data'
                      ? missingSuggestion
                        ? suggestionText(missingSuggestion)
                        : ''
                      : `${t('stu.budget')}: ${formatBdt(budget)} · ${t('cat.reserve')}: ${formatBdt(result.reserveBdt)}`}
                </p>
                {result.minimumSupportedBudgetBdt != null ? (
                  <p className="mt-3 text-[13px] font-bold">
                    {t('stu.minBudgetTpl').replace('{amount}', formatBdt(result.minimumSupportedBudgetBdt))}
                  </p>
                ) : null}
                {result.reason === 'over-budget' && result.suggestions.length > 0 ? (
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-muted">
                    {result.suggestions.map((suggestion, index) => (
                      <li key={`${suggestion.code}-${index}`}>{suggestionText(suggestion)}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-line bg-surface p-8 text-center text-[13px] leading-relaxed text-muted">
                {t('stu.intro')}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-6">
          <h2 className="text-[1.45rem] font-extrabold tracking-[-0.03em]">{t('sub.title')}</h2>
          <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">{t('sub.intro')}</p>

          {user ? (
            <>
              <form onSubmit={handleSubmitPrice} noValidate className="mt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sub-name" className="field-label">{t('sub.name')}</label>
                    <input
                      id="sub-name"
                      type="text"
                      value={subForm.title}
                      onChange={(e) => updateSubField('title', e.target.value)}
                      placeholder="AC bus, Dhaka to Bandarban (one way)"
                      className="field-control mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="sub-amount" className="field-label">{t('sub.amount')}</label>
                    <input
                      id="sub-amount"
                      type="text"
                      inputMode="numeric"
                      value={subForm.amountBdt}
                      onChange={(e) => updateSubField('amountBdt', e.target.value)}
                      placeholder="950"
                      className="field-control mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="sub-category" className="field-label">{t('sub.category')}</label>
                    <select
                      id="sub-category"
                      value={subForm.category}
                      onChange={(e) => updateSubField('category', e.target.value)}
                      className="field-control mt-1.5"
                    >
                      <option value="transport">Transport</option>
                      <option value="accommodation">Accommodation</option>
                      <option value="food">Food</option>
                      <option value="local_transport">Local transport</option>
                      <option value="attractions">Attractions</option>
                      <option value="activities">Activities</option>
                      <option value="guide_service">Guide service</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sub-subcategory" className="field-label">{t('sub.subcategory')}</label>
                    <input
                      id="sub-subcategory"
                      type="text"
                      value={subForm.subcategory}
                      onChange={(e) => updateSubField('subcategory', e.target.value)}
                      placeholder="bus, hostel…"
                      className="field-control mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="sub-destination" className="field-label">{t('search.destination')}</label>
                    <select
                      id="sub-destination"
                      value={subForm.destinationSlug || destinationSlug}
                      onChange={(e) => updateSubField('destinationSlug', e.target.value)}
                      className="field-control mt-1.5"
                    >
                      {destinations.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sub-origin" className="field-label">{t('search.origin')}</label>
                    <select
                      id="sub-origin"
                      value={subForm.origin}
                      onChange={(e) => updateSubField('origin', e.target.value)}
                      className="field-control mt-1.5"
                    >
                      <option value="">—</option>
                      {origins.map((place) => (
                        <option key={place} value={place}>{place}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sub-unit" className="field-label">{t('sub.unit')}</label>
                    <select
                      id="sub-unit"
                      value={subForm.unit}
                      onChange={(e) => updateSubField('unit', e.target.value)}
                      className="field-control mt-1.5"
                    >
                      <option value="per_person">per person</option>
                      <option value="per_person_round_trip">per person round trip</option>
                      <option value="per_room_night">per room / night</option>
                      <option value="per_person_night">per person / night</option>
                      <option value="per_person_day">per person / day</option>
                      <option value="per_trip">per trip</option>
                      <option value="per_group">per group</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sub-covered" className="field-label">{t('sub.peopleCovered')}</label>
                    <input
                      id="sub-covered"
                      type="text"
                      inputMode="numeric"
                      value={subForm.peopleCovered}
                      onChange={(e) => updateSubField('peopleCovered', e.target.value)}
                      className="field-control mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="sub-provider" className="field-label">{t('sub.provider')}</label>
                    <input
                      id="sub-provider"
                      type="text"
                      value={subForm.providerName}
                      onChange={(e) => updateSubField('providerName', e.target.value)}
                      className="field-control mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="sub-source" className="field-label">{t('sub.sourceName')}</label>
                    <input
                      id="sub-source"
                      type="text"
                      value={subForm.sourceName}
                      onChange={(e) => updateSubField('sourceName', e.target.value)}
                      placeholder="Counter ticket, 12 Nov 2026"
                      className="field-control mt-1.5"
                    />
                    <p className="mt-1 text-[11px] text-muted">{t('sub.sourceHint')}</p>
                  </div>
                  <div>
                    <label htmlFor="sub-hours" className="field-label">{t('sub.hours')}</label>
                    <input
                      id="sub-hours"
                      type="text"
                      inputMode="decimal"
                      value={subForm.typicalHours}
                      onChange={(e) => updateSubField('typicalHours', e.target.value)}
                      className="field-control mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="sub-comfort" className="field-label">{t('sub.comfort')}</label>
                    <select
                      id="sub-comfort"
                      value={subForm.comfortLevel}
                      onChange={(e) => updateSubField('comfortLevel', e.target.value)}
                      className="field-control mt-1.5"
                    >
                      <option value="">—</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {subError ? (
                  <p role="alert" className="mt-4 rounded-2xl bg-clay/10 px-4 py-3 text-[12.5px] text-clay">
                    {subError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={subSubmitting}
                  className="btn btn-dark btn-sm mt-5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {subSubmitting ? t('sub.submitting') : t('sub.submit')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>

              <h3 className="mt-8 text-[13px] font-extrabold tracking-[0.08em] text-muted uppercase">
                {t('sub.yourTitle')}
              </h3>
              {mySubmissions.length === 0 ? (
                <p className="mt-2 text-[13px] text-muted">{t('sub.none')}</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {mySubmissions.map((submission) => (
                    <li key={submission.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-bold">{submission.title}</span>
                        <span className="block text-[11px] text-muted">
                          {formatBdt(submission.amountBdt)} · {submission.unit.replaceAll('_', ' ')}
                          {submission.createdAt
                            ? ` · ${new Date(submission.createdAt).toLocaleDateString('en-GB')}`
                            : ''}
                        </span>
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] uppercase ${
                          submission.verificationStatus === 'pending'
                            ? 'bg-warning-soft text-warning'
                            : submission.verificationStatus === 'verified'
                              ? 'bg-lime-soft text-brand'
                              : 'bg-clay/10 text-clay'
                        }`}
                      >
                        {submission.verificationStatus === 'pending'
                          ? t('sub.pending')
                          : submission.verificationStatus === 'verified'
                            ? t('price.tierVerified')
                            : submission.verificationStatus}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="btn btn-dark btn-sm mt-5"
            >
              {t('sub.signIn')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

