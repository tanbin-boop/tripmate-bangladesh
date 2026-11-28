import { useParams } from 'react-router-dom'
import { PlaceholderPage } from './Placeholder'

export function ItineraryPlanner() {
  const { id } = useParams()

  return (
    <PlaceholderPage
      eyebrow="Itinerary"
      title={
        <>
          Day by day, <span className="serif-accent text-pine">planned.</span>
        </>
      }
      description="An editable day-by-day itinerary. Add, remove, reorder, and retime activities, add personal notes, and recalculate expenses as you go."
      phase="Phase 6 · Itinerary and map"
      bullets={[
        'Add, remove, reorder, and retime activities',
        'Per-activity time, cost, and duration',
        'Group nearby places to cut travel time',
        'Map view of the day’s route',
        ...(id ? [`Editing itinerary: ${id}`] : []),
      ]}
    />
  )
}
