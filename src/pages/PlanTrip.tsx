import { ArrowRight, Info } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { TripSearch } from '../components/TripSearch'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import { useLanguage } from '../context/language'
import { useAuthModal } from '../context/auth-modal'
import { destinationNames } from '../data/destinations'
import { usePageMeta } from '../hooks/usePageMeta'
import { createTrip } from '../lib/trips'
import type { TripDraft } from '../lib/trips'

export function PlanTrip() {
  const { t } = useLanguage()
  usePageMeta({
    title: t('nav.planTrip'),
    description:
      'Choose a destination, dates, and travellers to get an estimated trip cost and a simple day-by-day outline.',
    path: '/plan-trip',
  })

  const [searchParams, setSearchParams] = useSearchParams()
  const requestedDestination = searchParams.get('destination') ?? ''
  const [destination, setDestination] = useState(
    destinationNames.includes(requestedDestination) ? requestedDestination : '',
  )
  const { notify } = useToast()
  const { openAuth } = useAuthModal()
  const { user } = useAuth()
  const navigate = useNavigate()

  function handleDestinationChange(value: string) {
    setDestination(value)

    const next = new URLSearchParams(searchParams)
    if (value) next.set('destination', value)
    else next.delete('destination')
    setSearchParams(next, { replace: true })
  }

  async function handleSavePlan(draft: TripDraft) {
    if (!user) {
      notify(t('plan.createAccount'))
      openAuth('signup')
      return
    }

    const result = await createTrip(user.id, draft)

    if (result.error || !result.tripId) {
      notify(result.error ?? t('plan.saveError'))
      return
    }

    if (result.duplicate) {
      notify(t('plan.duplicate'))
      navigate(`/trip/${result.tripId}`)
      return
    }

    notify(t('plan.savedToast'))
    navigate(`/trip/${result.tripId}`)
  }

  return (
    <section className="bg-canvas pt-28 pb-16 md:pt-32 md:pb-24">
      <div className="container-x">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
          <div>
            <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
              <span
                className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
                aria-hidden="true"
              />
              {t('nav.planTrip')}
            </span>
            <h1 className="mt-3 max-w-2xl text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
              {t('plan.titleStart')} <span className="serif-accent text-accent">{t('plan.titleAccent')}</span>
            </h1>
            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
              {t('plan.intro')}
            </p>
          </div>

          <div className="border-t border-line pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
              {t('plan.budgetQ')}
            </p>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              {t('plan.budgetNote')}
            </p>
            <Link
              to="/budget-planner"
              className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-accent transition hover:text-brand"
            >
              {t('plan.openBudget')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <TripSearch
          destination={destination}
          onDestinationChange={handleDestinationChange}
          onSavePlan={handleSavePlan}
        />
      </div>

      <div className="container-x mt-4">
        <p className="flex max-w-3xl items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {t('plan.estimatesNote')}
        </p>
      </div>
    </section>
  )
}
