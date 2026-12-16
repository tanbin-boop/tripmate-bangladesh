import { Navigate, useParams } from 'react-router-dom'

export function ItineraryPlanner() {
  const { id } = useParams()
  return <Navigate to={id ? `/trip/${id}` : '/plan-trip'} replace />
}
