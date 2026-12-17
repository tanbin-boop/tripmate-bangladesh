import { formatDateKey, todayKey } from './calendar'
import type { GuideService, GuideServicePricingType } from './guideServices'
import { supabase } from './supabase'

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'confirmed'
  | 'completed'
  | 'cancelled'

export type BookingGuide = {
  id: string
  display_name: string
  profile_photo_url: string | null
  base_location: string | null
}

export type BookingService = {
  id: string
  title: string
  pricing_type: GuideServicePricingType
  price_bdt: number
  duration_hours: number | null
}

export type BookingReview = {
  id: string
  rating: number
  comment: string | null
  status: 'published' | 'hidden' | 'removed'
}

export type Booking = {
  id: string
  traveler_id: string
  guide_id: string
  service_id: string | null
  destination_slug: string | null
  trip_id: string | null
  start_date: string
  end_date: string
  start_time: string | null
  travellers: number
  agreed_price_bdt: number
  conditions: string | null
  status: BookingStatus
  guide_response: string | null
  created_at: string
  updated_at: string
  traveler_name: string | null
  traveler_phone: string | null
  service_title: string | null
  guide?: BookingGuide | null
  service?: BookingService | null
  trip?: { id: string; title: string } | null
  review?: BookingReview | null
}

export type CreateBookingInput = {
  guideId: string
  serviceId: string
  startDate: string
  endDate: string
  startTime: string
  travellers: number
  conditions: string
  tripId?: string
  destinationSlug?: string
}

export type BookingDecision = 'accepted' | 'rejected' | 'completed' | 'cancelled'

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Declined',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export function bookingStatusLabel(status: BookingStatus) {
  return BOOKING_STATUS_LABELS[status] ?? 'Unknown'
}

export function bookingStatusTone(status: BookingStatus) {
  if (status === 'pending') {
    return 'bg-warning-soft text-warning'
  }
  if (status === 'rejected' || status === 'cancelled') {
    return 'bg-clay/10 text-clay'
  }
  return 'bg-lime-soft text-brand'
}

export function bookingTotal(
  service: Pick<GuideService, 'pricing_type' | 'price_bdt'>,
  travellers: number,
) {
  const groupSize = Number.isFinite(travellers) ? Math.max(1, Math.round(travellers)) : 1
  return service.pricing_type === 'per_person'
    ? service.price_bdt * groupSize
    : service.price_bdt
}

export function formatBookingDateRange(startDate: string, endDate: string) {
  if (startDate === endDate) return formatDateKey(startDate)
  return `${formatDateKey(startDate)} – ${formatDateKey(endDate)}`
}

export type BookingValidationIssue =
  | { code: 'service' | 'dates' | 'startPast' | 'endBeforeStart' | 'travellersWhole' | 'travellersMinOne' }
  | { code: 'travellersMin'; min: number }
  | { code: 'travellersMax'; max: number }

export function validateBookingRequest(
  input: {
    service: Pick<GuideService, 'min_people' | 'max_people'> | null
    startDate: string
    endDate: string
    travellers: number
  },
  today = todayKey(),
): BookingValidationIssue | null {
  if (!input.service) return { code: 'service' }
  if (!input.startDate || !input.endDate) return { code: 'dates' }
  if (input.startDate < today) return { code: 'startPast' }
  if (input.endDate < input.startDate) return { code: 'endBeforeStart' }
  if (!Number.isInteger(input.travellers)) return { code: 'travellersWhole' }
  if (input.travellers < 1) return { code: 'travellersMinOne' }
  if (input.travellers < input.service.min_people) {
    return { code: 'travellersMin', min: input.service.min_people }
  }
  if (input.travellers > input.service.max_people) {
    return { code: 'travellersMax', max: input.service.max_people }
  }
  return null
}

function bookingError(error: { message?: string } | null, fallback: string) {
  const message = error?.message?.toLowerCase() ?? ''
  const known = [
    'pending request',
    'already booked',
    'unavailable',
    'not accepting booking requests',
    'account is not active',
    'choose a start date',
    'end date must be',
    'choose at least one traveller',
    'choose one of the guide',
    'this service accepts',
    'cannot book your own',
    'mark those dates available',
    'only pending requests',
    'only accepted bookings',
    'booking not found',
    'cannot update this booking',
    'cannot cancel this booking',
    'no longer be cancelled',
    'choose your travel dates',
    'choose a valid destination',
    'choose one of your saved trips',
  ]

  return known.some((item) => message.includes(item)) ? (error?.message ?? fallback) : fallback
}

function firstBooking(data: unknown) {
  if (Array.isArray(data)) return (data[0] as Booking | undefined) ?? null
  return (data as Booking | null) ?? null
}

const bookingSelection =
  'id,traveler_id,guide_id,service_id,destination_slug,trip_id,start_date,end_date,start_time,travellers,agreed_price_bdt,conditions,status,guide_response,created_at,updated_at,traveler_name,traveler_phone,service_title'

export async function fetchTravelerBookings(userId: string) {
  const { data, error } = await supabase
    .from('guide_bookings')
    .select(
      `${bookingSelection},guide:guide_profiles!guide_bookings_guide_id_fkey(id,display_name,profile_photo_url,base_location),service:guide_services!guide_bookings_service_id_fkey(id,title,pricing_type,price_bdt,duration_hours),trip:trips!guide_bookings_trip_id_fkey(id,title),review:reviews!reviews_booking_id_fkey(id,rating,comment,status)`,
    )
    .eq('traveler_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    return { data: [] as Booking[], error: 'Could not load your booking requests.' }
  }

  return { data: data as unknown as Booking[], error: null }
}

export type BookableTrip = {
  id: string
  title: string
  start_date: string | null
  end_date: string | null
}

export async function fetchBookableTrips(userId: string) {
  const { data, error } = await supabase
    .from('trips')
    .select('id,title,start_date,end_date')
    .eq('user_id', userId)
    .in('status', ['draft', 'planned'])
    .order('created_at', { ascending: false })

  if (error) {
    return { data: [] as BookableTrip[], error: 'Could not load your saved trips.' }
  }

  return { data: data as BookableTrip[], error: null }
}

export async function fetchGuideBookings(guideId: string) {
  const { data, error } = await supabase
    .from('guide_bookings')
    .select(
      `${bookingSelection},service:guide_services!guide_bookings_service_id_fkey(id,title,pricing_type,price_bdt,duration_hours),review:reviews!reviews_booking_id_fkey(id,rating,comment,status)`,
    )
    .eq('guide_id', guideId)
    .order('created_at', { ascending: false })

  if (error) {
    return { data: [] as Booking[], error: 'Could not load booking requests.' }
  }

  return { data: data as unknown as Booking[], error: null }
}

export async function createBookingRequest(input: CreateBookingInput) {
  const { data, error } = await supabase.rpc('create_guide_booking', {
    p_guide_id: input.guideId,
    p_service_id: input.serviceId,
    p_start_date: input.startDate,
    p_end_date: input.endDate,
    p_start_time: input.startTime || null,
    p_travellers: input.travellers,
    p_trip_id: input.tripId || null,
    p_destination_slug: input.destinationSlug || null,
    p_conditions: input.conditions.trim() || null,
  })

  if (error || !data) {
    return {
      data: null,
      error: bookingError(error, 'Could not send this booking request. Please try again.'),
    }
  }

  return { data: data as string, error: null }
}

export async function respondToGuideBooking(
  bookingId: string,
  decision: BookingDecision,
  response: string,
) {
  const { data, error } = await supabase.rpc('respond_to_guide_booking', {
    p_booking_id: bookingId,
    p_decision: decision,
    p_response: response.trim() || null,
  })

  const booking = firstBooking(data)

  if (error || !booking) {
    return {
      data: null,
      error: bookingError(error, 'Could not update this booking. Please try again.'),
    }
  }

  return { data: booking, error: null }
}

export async function cancelGuideBooking(bookingId: string) {
  const { data, error } = await supabase.rpc('cancel_guide_booking', {
    p_booking_id: bookingId,
  })

  const booking = firstBooking(data)

  if (error || !booking) {
    return {
      data: null,
      error: bookingError(error, 'Could not cancel this booking. Please try again.'),
    }
  }

  return { data: booking, error: null }
}
