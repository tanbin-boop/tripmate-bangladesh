import { PlaceholderPage } from './Placeholder'

export function SearchResults() {
  return (
    <PlaceholderPage
      eyebrow="Search results"
      title={
        <>
          Compare before you <span className="serif-accent text-accent">commit.</span>
        </>
      }
      description="A results workspace for a generated trip: transport options, stays, attractions, restaurants, itinerary, and a live budget — all in one place."
      phase="Phase 4 · Trip results"
      bullets={[
        'Sortable transport and accommodation results',
        'Filters for price, time, and category',
        'Replace any option and watch the budget update',
        'Clear sample vs. verified data labels',
      ]}
    />
  )
}
