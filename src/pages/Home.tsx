import { useState } from 'react'
import { BudgetPlanner } from '../components/BudgetPlanner'
import { FAQ } from '../components/FAQ'
import { FeaturedExperiences } from '../components/FeaturedExperiences'
import { FeaturesSection } from '../components/FeaturesSection'
import { Footer } from '../components/Footer'
import { HeroSection } from '../components/HeroSection'
import { HowItWorks } from '../components/HowItWorks'
import { Navbar } from '../components/Navbar'
import { Newsletter } from '../components/Newsletter'
import { PlanningOptions } from '../components/PlanningOptions'
import { PopularDestinations } from '../components/PopularDestinations'
import { Testimonials } from '../components/Testimonials'
import { TripSearch } from '../components/TripSearch'
import { WaitlistModal } from '../components/ui/WaitlistModal'
import { useToast } from '../components/ui/toast'

type AuthMode = 'login' | 'signup'

export function Home() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [selectedDestination, setSelectedDestination] = useState("Cox's Bazar")
  const { notify } = useToast()

  function handleSelectDestination(name: string) {
    setSelectedDestination(name)
    notify(`${name} is ready in the planner. Adjust your dates and travellers.`)

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => {
      document.getElementById('search')?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    }, 80)
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-cream">
      <Navbar onOpenAuth={setAuthMode} />

      <main>
        <HeroSection onSelectDestination={handleSelectDestination} />

        <div className="relative z-30 -mt-14 md:-mt-20 lg:-mt-24">
          <TripSearch
            destination={selectedDestination}
            onDestinationChange={setSelectedDestination}
            onSavePlan={() => setAuthMode('signup')}
          />
        </div>

        <PlanningOptions />
        <PopularDestinations onSelect={handleSelectDestination} />
        <HowItWorks />
        <BudgetPlanner />
        <FeaturesSection />
        <FeaturedExperiences onSelect={handleSelectDestination} />
        <Testimonials />
        <FAQ />
        <Newsletter />
      </main>

      <Footer />

      <WaitlistModal mode={authMode} onClose={() => setAuthMode(null)} />
    </div>
  )
}
