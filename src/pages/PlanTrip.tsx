import { PlaceholderPage } from './Placeholder'

export function PlanTrip() {
  return (
    <PlaceholderPage
      eyebrow="Plan my trip"
      title={
        <>
          Your trip, <span className="serif-accent text-pine">your way.</span>
        </>
      }
      description="The destination-first workflow: choose where you want to go, when, and how you like to travel. TripMate then assembles transport, stays, food, attractions, and a full budget."
      phase="Phase 4 · Normal trip planner"
      bullets={[
        'Full trip preferences form with validation',
        'Transport, stay, and activity comparison',
        'Generated itinerary and budget breakdown',
        'Regenerate with adjusted preferences',
      ]}
    />
  )
}
