import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BudgetPlanner } from '../components/BudgetPlanner'
import { DestinationMarquee } from '../components/DestinationMarquee'
import { FAQ } from '../components/FAQ'
import { FeaturedExperiences } from '../components/FeaturedExperiences'
import { HeroSection } from '../components/HeroSection'
import { HowItWorks } from '../components/HowItWorks'
import { Newsletter } from '../components/Newsletter'
import { PlanningOptions } from '../components/PlanningOptions'
import { PopularDestinations } from '../components/PopularDestinations'
import { Testimonials } from '../components/Testimonials'
import { TripSearch } from '../components/TripSearch'
import { ScrollProgress } from '../components/ui/ScrollProgress'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import { useAuthModal } from '../context/auth-modal'
import { destinationNames } from '../data/destinations'
import { usePageMeta } from '../hooks/usePageMeta'
import { createTrip } from '../lib/trips'
import type { TripDraft } from '../lib/trips'

export function Home() {
  usePageMeta({
    title: 'Your destination. Your budget. Your perfect trip.',
    path: '/',
  })

  const [searchParams] = useSearchParams()
  const requestedDestination = searchParams.get('destination')
  const [selectedDestination, setSelectedDestination] = useState(() =>
    requestedDestination && destinationNames.includes(requestedDestination)
      ? requestedDestination
      : "Cox's Bazar",
  )
  const { notify } = useToast()
  const { openAuth } = useAuthModal()
  const { user } = useAuth()
  const navigate = useNavigate()

  async function handleSavePlan(draft: TripDraft) {
    if (!user) {
      notify('Create an account to save this trip.')
      openAuth('signup')
      return
    }

    const result = await createTrip(user.id, draft)

    if (result.error || !result.tripId) {
      notify(result.error ?? 'Could not save this trip. Please try again.')
      return
    }

    if (result.duplicate) {
      notify('You already saved this exact trip. Opening it now.')
      navigate(`/trip/${result.tripId}`)
      return
    }

    notify('Trip saved. Opening it now.')
    navigate(`/trip/${result.tripId}`)
  }

  function handleSelectDestination(name: string) {
    navigate(`/plan-trip?destination=${encodeURIComponent(name)}`)
  }

  return (
    <>
      <ScrollProgress />
      <HeroSection onSelectDestination={handleSelectDestination} />

      <div className="relative z-30 -mt-14 md:-mt-20 lg:-mt-24">
        <TripSearch
          destination={selectedDestination}
          onDestinationChange={setSelectedDestination}
          onSavePlan={handleSavePlan}
        />
      </div>

      <div className="pt-14 md:pt-20 lg:pt-24">
        <DestinationMarquee />
      </div>

      <PlanningOptions />
      <PopularDestinations onSelect={handleSelectDestination} />
      <HowItWorks />
      <BudgetPlanner />
      <FeaturedExperiences onSelect={handleSelectDestination} />
      <Testimonials />
      <FAQ />
      <Newsletter />
    </>
  )
}
