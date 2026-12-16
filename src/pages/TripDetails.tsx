import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Compass,
  MapPin,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Modal } from '../components/ui/Modal'
import { Reveal } from '../components/ui/Reveal'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import { useLanguage } from '../context/language'
import { origins } from '../data/destinations'
import { useDestinations } from '../hooks/useDestinations'
import { usePageMeta } from '../hooks/usePageMeta'
import { bookingStatusLabel, bookingStatusTone } from '../lib/bookings'
import type { BookingStatus } from '../lib/bookings'
import { requestAssistantPlan } from '../lib/assistant'
import type { AssistantPlanItem } from '../lib/assistant'
import { supabase } from '../lib/supabase'
import {
  TRIP_STATUSES,
  createItineraryItem,
  deleteTrip,
  deleteItineraryItem,
  moveItineraryItem,
  updateTrip,
  updateItineraryItem,
} from '../lib/trips'
import type { TripPatch, TripStatus } from '../lib/trips'

type TripRecord = {
  id: string
  title: string
  status: string
  destination_id: string | null
  origin: string | null
  start_date: string | null
  end_date: string | null
  travellers: number
  budget: number | null
  notes: string | null
  created_at: string
  destinations: { name: string; slug: string } | { name: string; slug: string }[] | null
}

type ItineraryItem = {
  id: string
  day_number: number
  start_time: string | null
  title: string
  location: string | null
  notes: string | null
  cost: number | null
  sort_order: number
}

type BudgetItem = {
  id: string
  category: string
  label: string | null
  amount: number
}

type TripGuideBooking = {
  id: string
  guide_id: string
  status: BookingStatus
  service_title: string | null
  start_date: string
  end_date: string
  agreed_price_bdt: number
  guide:
    | { id: string; display_name: string; profile_photo_url: string | null }
    | { id: string; display_name: string; profile_photo_url: string | null }[]
    | null
}

function guideName(booking: TripGuideBooking) {
  const guide = Array.isArray(booking.guide) ? booking.guide[0] : booking.guide
  return guide?.display_name ?? 'Local guide'
}

function groupItineraryByDay(items: ItineraryItem[]) {
  const groups: Array<{ day: number; items: ItineraryItem[] }> = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last.day === item.day_number) last.items.push(item)
    else groups.push({ day: item.day_number, items: [item] })
  }
  return groups
}

const statusStyles: Record<string, string> = {
  draft: 'bg-canvas text-muted ring-line',
  planned: 'bg-lime-soft text-brand ring-lime/40',
  completed: 'bg-forest text-cream ring-forest',
  cancelled: 'bg-clay/10 text-clay ring-clay/20',
}

function destinationName(trip: TripRecord) {
  if (Array.isArray(trip.destinations)) {
    return trip.destinations[0]?.name ?? 'Destination not set'
  }
  return trip.destinations?.name ?? 'Destination not set'
}

function formatDate(iso: string | null) {
  if (!iso) return 'Not set'
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatRange(start: string | null, end: string | null) {
  if (!start && !end) return 'Dates not set'
  if (start && end) return `${formatDate(start)} – ${formatDate(end)}`
  return formatDate(start ?? end)
}

function taka(value: number) {
  return `৳${Math.round(value).toLocaleString('en-US')}`
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }

  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '-9999px'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  document.body.removeChild(area)
}

export function TripDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { notify } = useToast()
  const { user } = useAuth()
  const { lang } = useLanguage()
  const userId = user?.id
  const { data: destinations } = useDestinations()
  const [trip, setTrip] = useState<TripRecord | null>(null)
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([])
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([])
  const [guideBookings, setGuideBookings] = useState<TripGuideBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [itemForm, setItemForm] = useState({ title: '', startTime: '', location: '', cost: '', notes: '' })
  const [itemBusy, setItemBusy] = useState(false)
  const [itemError, setItemError] = useState('')
  const [confirmingDeleteItemId, setConfirmingDeleteItemId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({ dayNumber: '1', title: '', startTime: '', location: '', cost: '', notes: '' })
  const [addSaving, setAddSaving] = useState(false)
  const [addError, setAddError] = useState('')
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [assistantApplying, setAssistantApplying] = useState(false)
  const [assistantError, setAssistantError] = useState('')
  const [assistantItems, setAssistantItems] = useState<AssistantPlanItem[]>([])
  const [assistantSelected, setAssistantSelected] = useState<number[]>([])
  const [editOpen, setEditOpen] = useState(false)
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')
  const [editForm, setEditForm] = useState({
    title: '',
    destinationId: '',
    origin: 'Dhaka',
    startDate: '',
    endDate: '',
    travellers: '2',
    status: 'planned' as TripStatus,
    notes: '',
  })

  function openEdit() {
    if (!trip) return
    setEditForm({
      title: trip.title,
      destinationId: trip.destination_id ?? '',
      origin: trip.origin ?? 'Dhaka',
      startDate: trip.start_date ?? '',
      endDate: trip.end_date ?? '',
      travellers: String(trip.travellers || 1),
      status: TRIP_STATUSES.includes(trip.status as TripStatus)
        ? (trip.status as TripStatus)
        : 'draft',
      notes: trip.notes ?? '',
    })
    setEditError('')
    setEditOpen(true)
  }

  async function handleEditSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId || !trip || editSaving) return
    setEditError('')

    const patch: TripPatch = {
      title: editForm.title,
      destinationId: editForm.destinationId || null,
      origin: editForm.origin,
      startDate: editForm.startDate || null,
      endDate: editForm.endDate || null,
      travellers: Number(editForm.travellers),
      status: editForm.status,
      notes: editForm.notes,
    }

    setEditSaving(true)
    try {
      const result = await updateTrip(userId, trip.id, patch)
      if (result.error) {
        setEditError(result.error)
        return
      }
      setEditOpen(false)
      setReloadKey((key) => key + 1)
      notify('Trip updated.')
    } finally {
      setEditSaving(false)
    }
  }

  usePageMeta({
    title: trip?.title ?? 'Trip details',
    description: trip
      ? `Your TripMate plan for ${destinationName(trip)}: dates, itinerary, and a budget estimate.`
      : undefined,
    path: `/trip/${id ?? ''}`,
    noindex: true,
  })

  useEffect(() => {
    if (!userId || !id) return
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      setNotFound(false)

      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select(
          'id, title, status, destination_id, origin, start_date, end_date, travellers, budget, notes, created_at, destinations(name, slug)',
        )
        .eq('id', id)
        .eq('user_id', userId)
        .maybeSingle()

      if (!active) return

      if (tripError) {
        setError('Could not load this trip. Check your connection and try again.')
        setLoading(false)
        return
      }

      if (!tripData) {
        setNotFound(true)
        setLoading(false)
        return
      }

      const [itineraryResult, budgetResult, guideResult] = await Promise.all([
        supabase
          .from('itinerary_items')
          .select('id, day_number, start_time, title, location, notes, cost, sort_order')
          .eq('trip_id', id)
          .order('day_number', { ascending: true })
          .order('sort_order', { ascending: true }),
        supabase
          .from('budget_items')
          .select('id, category, label, amount')
          .eq('trip_id', id)
          .order('created_at', { ascending: true }),
        supabase
          .from('guide_bookings')
          .select(
            'id,guide_id,status,service_title,start_date,end_date,agreed_price_bdt,guide:guide_profiles!guide_bookings_guide_id_fkey(id,display_name,profile_photo_url)',
          )
          .eq('trip_id', id)
          .in('status', ['pending', 'accepted', 'confirmed', 'completed'])
          .order('created_at', { ascending: false }),
      ])

      if (!active) return

      setTrip(tripData as unknown as TripRecord)
      setItinerary((itineraryResult.data ?? []) as ItineraryItem[])
      setBudgetItems((budgetResult.data ?? []) as BudgetItem[])
      setGuideBookings((guideResult.data ?? []) as unknown as TripGuideBooking[])
      setLoading(false)
    }

    void load()

    return () => {
      active = false
    }
  }, [id, userId, reloadKey])

  async function handleDelete() {
    if (!userId || !trip) return
    setDeleting(true)
    setDeleteError('')
    const result = await deleteTrip(userId, trip.id)
    setDeleting(false)

    if (result.error) {
      setDeleteError(result.error)
      return
    }

    notify('Trip deleted.')
    navigate('/saved-trips', { replace: true })
  }

  async function refetchItinerary() {
    if (!trip) return
    const { data, error } = await supabase
      .from('itinerary_items')
      .select('id, day_number, start_time, title, location, notes, cost, sort_order')
      .eq('trip_id', trip.id)
      .order('day_number', { ascending: true })
      .order('sort_order', { ascending: true })
    if (error) {
      setItemError('Could not refresh the itinerary order. Please reload the page.')
      return
    }
    if (data) setItinerary(data as ItineraryItem[])
  }

  function startEditItem(item: ItineraryItem) {
    setItemError('')
    setEditingItemId(item.id)
    setItemForm({
      title: item.title,
      startTime: item.start_time ?? '',
      location: item.location ?? '',
      cost: item.cost != null ? String(item.cost) : '',
      notes: item.notes ?? '',
    })
  }

  async function handleSaveItem(event: FormEvent<HTMLFormElement>, item: ItineraryItem) {
    event.preventDefault()
    if (itemBusy) return
    setItemError('')
    setItemBusy(true)
    try {
      const result = await updateItineraryItem(item.id, {
        dayNumber: item.day_number,
        title: itemForm.title,
        startTime: itemForm.startTime || null,
        location: itemForm.location,
        notes: itemForm.notes,
        cost: itemForm.cost.trim() === '' ? null : Number(itemForm.cost),
      })
      if (result.error) {
        setItemError(result.error)
        return
      }
      setItinerary((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? {
                ...entry,
                title: itemForm.title.trim(),
                start_time: itemForm.startTime || null,
                location: itemForm.location.trim() || null,
                notes: itemForm.notes.trim() || null,
                cost: itemForm.cost.trim() === '' ? null : Number(itemForm.cost),
              }
            : entry,
        ),
      )
      setEditingItemId(null)
      notify('Activity updated.')
    } finally {
      setItemBusy(false)
    }
  }

  async function handleDeleteItem(item: ItineraryItem) {
    if (itemBusy) return
    setItemError('')
    setItemBusy(true)
    try {
      const result = await deleteItineraryItem(item.id)
      if (result.error) {
        setItemError(result.error)
        return
      }
      setItinerary((current) => current.filter((entry) => entry.id !== item.id))
      setConfirmingDeleteItemId(null)
      notify('Activity removed.')
    } finally {
      setItemBusy(false)
    }
  }

  async function handleMoveItem(item: ItineraryItem, direction: 'up' | 'down') {
    if (!trip || itemBusy) return
    setItemError('')
    setItemBusy(true)
    try {
      const result = await moveItineraryItem(trip.id, item.id, direction)
      if (result.error) {
        setItemError(result.error)
        return
      }
      await refetchItinerary()
    } finally {
      setItemBusy(false)
    }
  }

  async function handleAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trip || addSaving) return
    setAddError('')
    setAddSaving(true)
    try {
      const result = await createItineraryItem(trip.id, {
        dayNumber: Number(addForm.dayNumber),
        title: addForm.title,
        startTime: addForm.startTime || null,
        location: addForm.location,
        notes: addForm.notes,
        cost: addForm.cost.trim() === '' ? null : Number(addForm.cost),
      })
      if (result.error || !result.data) {
        setAddError(result.error ?? 'Could not add this activity.')
        return
      }
      const created = result.data as ItineraryItem
      setItinerary((current) =>
        [...current, created].sort(
          (a, b) => a.day_number - b.day_number || a.sort_order - b.sort_order,
        ),
      )
      setAddForm({ dayNumber: String(created.day_number), title: '', startTime: '', location: '', cost: '', notes: '' })
      setAddOpen(false)
      notify('Activity added.')
    } finally {
      setAddSaving(false)
    }
  }

  async function handleSuggestPlan() {
    if (!trip || assistantLoading || assistantApplying) return
    setAssistantError('')
    setAssistantOpen(true)
    setAssistantLoading(true)
    try {
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) {
        setAssistantItems([])
        setAssistantSelected([])
        setAssistantError('Sign in again to use the assistant.')
        return
      }

      const destination = destinationName(trip)
      const result = await requestAssistantPlan(
        {
          destination: destination === 'Destination not set' ? trip.title : destination,
          startDate: trip.start_date,
          endDate: trip.end_date,
          travellers: trip.travellers || 1,
          budget: trip.budget,
          existing: itinerary.map((item) => item.title),
          lang,
        },
        token,
      )

      setAssistantItems(result.items)
      setAssistantSelected(result.items.map((_, index) => index))
      setAssistantError(result.error ?? '')
    } finally {
      setAssistantLoading(false)
    }
  }

  async function handleApplyAssistant() {
    const chosen = assistantItems.filter((_, index) => assistantSelected.includes(index))
    if (!trip || assistantApplying || chosen.length === 0) return
    setAssistantError('')
    setAssistantApplying(true)
    try {
      for (const item of chosen) {
        const result = await createItineraryItem(trip.id, {
          dayNumber: item.dayNumber,
          startTime: item.startTime,
          title: item.title,
          location: item.location,
          notes: item.notes,
          cost: item.cost,
        })
        if (result.error) {
          setAssistantError(result.error)
          await refetchItinerary()
          return
        }
      }
      await refetchItinerary()
      setAssistantItems([])
      setAssistantSelected([])
      setAssistantOpen(false)
      notify('Suggested activities added.')
    } finally {
      setAssistantApplying(false)
    }
  }

  if (loading) {
    return (
      <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
        <div className="container-x">
          <div className="h-8 w-48 animate-pulse rounded-full bg-line/70" aria-hidden="true" />
          <div className="mt-5 h-14 w-full max-w-xl animate-pulse rounded-2xl bg-line/60" aria-hidden="true" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-2xl border border-line bg-surface"
                aria-hidden="true"
              />
            ))}
          </div>
          <div className="mt-6 h-72 animate-pulse rounded-[1.75rem] border border-line bg-surface" aria-hidden="true" />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
        <div className="container-x">
          <div className="rounded-[1.5rem] border border-clay/20 bg-clay/8 p-8 text-center">
            <h1 className="text-[22px] font-extrabold tracking-[-0.03em]">This trip did not load.</h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">{error}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setReloadKey((value) => value + 1)}
                className="btn btn-dark btn-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
              <Link to="/saved-trips" className="btn btn-light btn-sm">
                Back to saved trips
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (notFound || !trip) {
    return (
      <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
        <div className="container-x">
          <div className="rounded-[1.5rem] border border-dashed border-line bg-surface p-8 text-center shadow-card sm:p-12">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lime-soft text-brand">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-[22px] font-extrabold tracking-[-0.03em]">
              That trip is not in your account.
            </h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              It may have been removed, or the link belongs to another account.
            </p>
            <Link to="/saved-trips" className="btn btn-dark btn-sm mt-6">
              Back to saved trips
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const budgetTotal = budgetItems.reduce((sum, item) => sum + Number(item.amount), 0)
  const estimatedTotal = Number(trip.budget ?? budgetTotal)
  const perPerson = trip.travellers > 0 ? estimatedTotal / trip.travellers : estimatedTotal
  const place = destinationName(trip)

  const stats = [
    { label: 'Destination', value: place, icon: MapPin },
    { label: 'Dates', value: formatRange(trip.start_date, trip.end_date), icon: CalendarDays },
    {
      label: 'Travellers',
      value: `${trip.travellers} ${trip.travellers === 1 ? 'person' : 'people'}`,
      icon: Users,
    },
    { label: 'Estimated total', value: taka(estimatedTotal), icon: Wallet },
  ]

  const buildSummary = () => {
    const lines = [
      'TRIPMATE BANGLADESH',
      trip.title,
      '',
      `Destination: ${place}`,
      `Dates: ${formatRange(trip.start_date, trip.end_date)}`,
      `Travellers: ${trip.travellers}`,
      `Estimated total: ${taka(estimatedTotal)} (${taka(perPerson)} per person)`,
    ]

    if (trip.notes) lines.push(`Notes: ${trip.notes}`)

    if (itinerary.length > 0) {
      lines.push('', 'ITINERARY')
      for (const item of itinerary) {
        const location = item.location ? ` — ${item.location}` : ''
        const cost = item.cost ? ` (${taka(Number(item.cost))})` : ''
        lines.push(`Day ${item.day_number}: ${item.title}${location}${cost}`)
      }
    }

    if (guideBookings.length > 0) {
      lines.push('', 'LOCAL GUIDES')
      for (const booking of guideBookings) {
        lines.push(
          `${guideName(booking)} — ${booking.service_title ?? 'Guide service'} (${bookingStatusLabel(booking.status)}): ${taka(Number(booking.agreed_price_bdt))}`,
        )
      }
    }

    if (budgetItems.length > 0) {
      lines.push('', 'BUDGET')
      for (const item of budgetItems) {
        lines.push(`${item.label ?? item.category}: ${taka(Number(item.amount))}`)
      }
      lines.push(`Total: ${taka(estimatedTotal)}`)
    }

    lines.push('', 'Sample estimate — no live availability checked.')
    return lines.join('\n')
  }

  const handleShare = async () => {
    const summary = buildSummary()

    try {
      if (navigator.share) {
        await navigator.share({ title: trip.title, text: summary })
        return
      }

      await copyText(summary)
      notify('Trip summary copied to your clipboard.')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      notify('Could not share this trip. Try Print instead.')
    }
  }

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28 print:bg-surface print:pt-0 print:pb-0">
      <div className="container-x">
        <div className="hidden print:block">
          <p className="text-[10px] font-bold tracking-[0.18em] text-muted uppercase">
            TripMate Bangladesh
          </p>
          <h1 className="mt-2 text-[26px] leading-tight font-extrabold tracking-[-0.03em]">
            {trip.title}
          </h1>
          <p className="mt-2 text-[12px] text-muted">
            {place} · {formatRange(trip.start_date, trip.end_date)} · {trip.travellers}{' '}
            {trip.travellers === 1 ? 'traveller' : 'travellers'}
          </p>
          {trip.notes ? <p className="mt-3 text-[12px] text-muted">{trip.notes}</p> : null}

          <table className="mt-6 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr>
                <th className="border-b border-line pb-2 font-bold">Day</th>
                <th className="border-b border-line pb-2 font-bold">Plan</th>
                <th className="border-b border-line pb-2 text-right font-bold">Cost</th>
              </tr>
            </thead>
            <tbody>
              {itinerary.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-3 text-muted">
                    No itinerary items saved.
                  </td>
                </tr>
              ) : (
                itinerary.map((item) => (
                  <tr key={item.id}>
                    <td className="border-b border-line/70 py-2 align-top">Day {item.day_number}</td>
                    <td className="border-b border-line/70 py-2 align-top">
                      {item.title}
                      {item.location ? (
                        <span className="block text-muted">{item.location}</span>
                      ) : null}
                    </td>
                    <td className="border-b border-line/70 py-2 text-right align-top">
                      {item.cost ? taka(Number(item.cost)) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="mt-6">
            <h2 className="text-[13px] font-extrabold">Budget</h2>
            <table className="mt-2 w-full border-collapse text-left text-[12px]">
              <tbody>
                {budgetItems.map((item) => (
                  <tr key={item.id}>
                    <td className="border-b border-line/70 py-1.5 capitalize">
                      {item.label ?? item.category}
                    </td>
                    <td className="border-b border-line/70 py-1.5 text-right">
                      {taka(Number(item.amount))}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-2 font-extrabold">Estimated total</td>
                  <td className="pt-2 text-right font-extrabold">{taka(estimatedTotal)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2 text-[10.5px] text-muted">
              About {taka(perPerson)} per traveller. Sample estimate — no live availability checked.
            </p>
          </div>
        </div>

        <div className="print:hidden">
          <Reveal>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted">
              <li>
                <Link to="/saved-trips" className="transition hover:text-brand">
                  Saved trips
                </Link>
              </li>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <li aria-current="page" className="text-ink">
                {trip.title}
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.12em] uppercase ring-1 ${
                  statusStyles[trip.status] ?? statusStyles.draft
                }`}
              >
                {trip.status}
              </span>
              <h1 className="mt-4 text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
                {trip.title}
              </h1>
              <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] font-semibold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {place}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {formatRange(trip.start_date, trip.end_date)}
                </span>
              </p>
              {trip.notes ? (
                <p className="mt-3 max-w-xl text-[12.5px] leading-relaxed text-muted">{trip.notes}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={openEdit}
                aria-expanded={editOpen}
                className="btn btn-light btn-sm"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit trip
              </button>
              <Link to="/saved-trips" className="btn btn-light btn-sm">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Saved trips
              </Link>
              <Link to="/plan-trip" className="btn btn-dark btn-sm">
                Plan another trip
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button type="button" onClick={handleShare} className="btn btn-light btn-sm">
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Share
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn btn-light btn-sm"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteError('')
                  setDeleteOpen(true)
                }}
                className="btn btn-light btn-sm hover:text-clay"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            </div>
          </div>
        </Reveal>

        {editOpen ? (
          <form
            onSubmit={handleEditSave}
            noValidate
            className="mt-6 rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6"
          >
            <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Edit trip</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-title" className="field-label">Title</label>
                <input
                  id="edit-title"
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-destination" className="field-label">Destination</label>
                <select
                  id="edit-destination"
                  value={editForm.destinationId}
                  onChange={(e) => setEditForm((f) => ({ ...f, destinationId: e.target.value }))}
                  className="field-control"
                >
                  <option value="">No destination</option>
                  {destinations.map((d) => (
                    <option key={d.dbId} value={d.dbId}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-muted">
                  Changing destination keeps your current itinerary items — edit them below.
                </p>
              </div>
              <div>
                <label htmlFor="edit-origin" className="field-label">Starting from</label>
                <select
                  id="edit-origin"
                  value={editForm.origin}
                  onChange={(e) => setEditForm((f) => ({ ...f, origin: e.target.value }))}
                  className="field-control"
                >
                  {(origins as readonly string[]).includes(editForm.origin) ? null : editForm.origin ? (
                    <option value={editForm.origin}>{editForm.origin}</option>
                  ) : null}
                  {origins.map((origin) => (
                    <option key={origin} value={origin}>
                      {origin}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-status" className="field-label">Status</label>
                <select
                  id="edit-status"
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, status: e.target.value as TripStatus }))
                  }
                  className="field-control"
                >
                  {TRIP_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-start" className="field-label">Start date</label>
                <input
                  id="edit-start"
                  type="date"
                  value={editForm.startDate}
                  onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-end" className="field-label">End date</label>
                <input
                  id="edit-end"
                  type="date"
                  value={editForm.endDate}
                  onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-travellers" className="field-label">Travellers</label>
                <input
                  id="edit-travellers"
                  type="number"
                  min="1"
                  value={editForm.travellers}
                  onChange={(e) => setEditForm((f) => ({ ...f, travellers: e.target.value }))}
                  className="field-control"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="edit-notes" className="field-label">Notes</label>
                <textarea
                  id="edit-notes"
                  value={editForm.notes}
                  onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={3}
                  className="w-full resize-y rounded-2xl border border-line bg-surface px-3.5 py-3 text-[14px] font-medium text-ink outline-none transition hover:border-pine/35 focus:border-pine focus:ring-4 focus:ring-pine/8"
                />
              </div>
            </div>

            {editError ? (
              <p
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {editError}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={editSaving}
                className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-70"
              >
                {editSaving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                disabled={editSaving}
                onClick={() => setEditOpen(false)}
                className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft text-brand">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-2xs font-bold tracking-[0.13em] text-muted uppercase">
                  {stat.label}
                </p>
                <p className="mt-1 text-[14px] font-extrabold tracking-[-0.02em]">{stat.value}</p>
              </div>
            )
          })}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Reveal>
            <div className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="eyebrow text-accent">Day by day</span>
                  <h2 className="mt-2 text-[20px] font-extrabold tracking-[-0.03em]">
                    Your itinerary
                  </h2>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSuggestPlan()}
                    disabled={assistantLoading || assistantApplying}
                    className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {assistantLoading ? 'Thinking…' : 'Suggest a plan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddError('')
                      if (!addOpen) {
                        const maxDay = itinerary.reduce(
                          (max, entry) => Math.max(max, entry.day_number),
                          1,
                        )
                        setAddForm((current) => ({ ...current, dayNumber: String(maxDay) }))
                      }
                      setAddOpen((value) => !value)
                    }}
                    aria-expanded={addOpen}
                    className="btn btn-dark btn-sm shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add activity
                  </button>
                </div>
              </div>

              {assistantOpen ? (
                <div className="mt-5 rounded-2xl border border-line bg-canvas/60 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12.5px] font-extrabold tracking-[-0.01em]">
                      Suggested plan
                    </p>
                    <button
                      type="button"
                      disabled={assistantApplying}
                      onClick={() => {
                        setAssistantOpen(false)
                        setAssistantItems([])
                        setAssistantError('')
                      }}
                      className="text-[11px] font-bold text-muted underline underline-offset-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Discard
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    AI suggestions only — check prices and opening times before relying on them.
                    Untick anything you don't want to add.
                  </p>

                  {assistantError ? (
                    <p
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {assistantError}
                    </p>
                  ) : null}

                  {assistantItems.length > 0 ? (
                    <>
                      <ul className="mt-3 space-y-2">
                        {assistantItems.map((item, index) => (
                          <li
                            key={`${item.dayNumber}-${index}-${item.title}`}
                            className={`rounded-xl border border-line/80 bg-surface px-3.5 py-2.5 ${
                              assistantSelected.includes(index) ? '' : 'opacity-50'
                            }`}
                          >
                            <label className="flex cursor-pointer items-start gap-2.5">
                              <input
                                type="checkbox"
                                checked={assistantSelected.includes(index)}
                                disabled={assistantApplying}
                                onChange={(event) =>
                                  setAssistantSelected((prev) =>
                                    event.target.checked
                                      ? [...prev, index]
                                      : prev.filter((i) => i !== index),
                                  )
                                }
                                aria-label={`Add ${item.title} to itinerary`}
                                className="accent-accent mt-0.5 h-4 w-4 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                              />
                              <span>
                                <span className="block text-[12.5px] font-extrabold">
                                  <span className="mr-2 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                                    Day {item.dayNumber}
                                  </span>
                                  {item.title}
                                </span>
                                <span className="mt-0.5 block text-[11px] text-muted">
                                  {[item.startTime, item.location, item.cost != null ? taka(item.cost) : null]
                                    .filter(Boolean)
                                    .join(' · ') || 'Time and cost not set'}
                                </span>
                                {item.notes ? (
                                  <span className="mt-1 block text-[11px] leading-relaxed text-muted">
                                    {item.notes}
                                  </span>
                                ) : null}
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={assistantApplying || assistantSelected.length === 0}
                          onClick={() => void handleApplyAssistant()}
                          className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {assistantApplying
                            ? 'Adding…'
                            : `Add ${assistantSelected.length} to itinerary`}
                        </button>
                        <button
                          type="button"
                          disabled={assistantApplying}
                          onClick={() => {
                            setAssistantOpen(false)
                            setAssistantItems([])
                            setAssistantError('')
                          }}
                          className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          Discard
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}

              {itemError && !editingItemId ? (
                <p
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {itemError}
                </p>
              ) : null}

              {itinerary.length === 0 ? (
                <p className="mt-5 rounded-2xl border border-dashed border-line bg-canvas/50 px-4 py-3.5 text-[12.5px] leading-relaxed text-muted">
                  No activities yet. Add your first activity to start planning day by day.
                </p>
              ) : (
                <div className="mt-5 space-y-5">
                  {groupItineraryByDay(itinerary).map((group) => (
                    <section key={group.day} aria-label={`Day ${group.day}`}>
                      <h3 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-muted uppercase">
                        <span className="grid h-6 min-w-6 place-items-center rounded-full bg-forest px-1.5 text-[10px] font-extrabold text-lime">
                          D{group.day}
                        </span>
                        Day {group.day}
                      </h3>
                      <ol className="mt-2 space-y-3">
                        {group.items.map((item) => {
                          const siblings = group.items
                          const siblingIndex = siblings.findIndex((entry) => entry.id === item.id)
                          const isEditing = editingItemId === item.id
                          const confirmingDelete = confirmingDeleteItemId === item.id
                          return (
                            <li
                              key={item.id}
                              className="flex gap-3 rounded-2xl border border-line/80 bg-canvas/40 p-4"
                            >
                        {isEditing ? (
                          <form
                            onSubmit={(event) => void handleSaveItem(event, item)}
                            noValidate
                            className="min-w-0 flex-1"
                          >
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="sm:col-span-2">
                                <label htmlFor={`item-title-${item.id}`} className="field-label">Title</label>
                                <input id={`item-title-${item.id}`} type="text" value={itemForm.title} onChange={(e) => setItemForm((f) => ({ ...f, title: e.target.value }))} className="field-control" />
                              </div>
                              <div>
                                <label htmlFor={`item-time-${item.id}`} className="field-label">Time (optional)</label>
                                <input id={`item-time-${item.id}`} type="time" value={itemForm.startTime} onChange={(e) => setItemForm((f) => ({ ...f, startTime: e.target.value }))} className="field-control" />
                              </div>
                              <div>
                                <label htmlFor={`item-cost-${item.id}`} className="field-label">Cost (৳, optional)</label>
                                <input id={`item-cost-${item.id}`} type="number" min="0" value={itemForm.cost} onChange={(e) => setItemForm((f) => ({ ...f, cost: e.target.value }))} className="field-control" />
                              </div>
                              <div className="sm:col-span-2">
                                <label htmlFor={`item-location-${item.id}`} className="field-label">Location (optional)</label>
                                <input id={`item-location-${item.id}`} type="text" value={itemForm.location} onChange={(e) => setItemForm((f) => ({ ...f, location: e.target.value }))} className="field-control" />
                              </div>
                              <div className="sm:col-span-2">
                                <label htmlFor={`item-notes-${item.id}`} className="field-label">Notes (optional)</label>
                                <textarea id={`item-notes-${item.id}`} value={itemForm.notes} onChange={(e) => setItemForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className="w-full resize-y rounded-2xl border border-line bg-surface px-3.5 py-3 text-[14px] font-medium text-ink outline-none transition hover:border-pine/35 focus:border-pine focus:ring-4 focus:ring-pine/8" />
                              </div>
                            </div>
                            {itemError ? (
                              <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                {itemError}
                              </p>
                            ) : null}
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button type="submit" disabled={itemBusy} className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                                {itemBusy ? 'Saving…' : 'Save activity'}
                              </button>
                              <button type="button" disabled={itemBusy} onClick={() => { setEditingItemId(null); setItemError('') }} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <p className="text-[14px] font-extrabold tracking-[-0.02em]">{item.title}</p>
                              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{item.location ?? place}</span>
                                {item.start_time ? <span>· {item.start_time.slice(0, 5)}</span> : null}
                              </p>
                              {item.notes ? (
                                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                                  {item.notes}
                                </p>
                              ) : null}
                              {item.cost ? (
                                <p className="mt-1.5 text-[11px] font-bold text-accent">
                                  {taka(Number(item.cost))}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex shrink-0 flex-col gap-1">
                              <button
                                type="button"
                                disabled={itemBusy || siblingIndex <= 0}
                                onClick={() => void handleMoveItem(item, 'up')}
                                aria-label={`Move ${item.title} up`}
                                className="grid h-8 w-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={itemBusy || siblingIndex >= siblings.length - 1}
                                onClick={() => void handleMoveItem(item, 'down')}
                                aria-label={`Move ${item.title} down`}
                                className="grid h-8 w-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={itemBusy}
                                onClick={() => startEditItem(item)}
                                aria-label={`Edit ${item.title}`}
                                className="grid h-8 w-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              {confirmingDelete ? (
                                <button
                                  type="button"
                                  disabled={itemBusy}
                                  onClick={() => void handleDeleteItem(item)}
                                  className="rounded-full bg-clay px-2.5 py-1 text-[10px] font-bold whitespace-nowrap text-white disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  Confirm remove
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={itemBusy}
                                  onClick={() => setConfirmingDeleteItemId(item.id)}
                                  aria-label={`Remove ${item.title}`}
                                  className="grid h-8 w-8 place-items-center rounded-full bg-surface text-clay ring-1 ring-line transition hover:bg-clay/10 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              )}
                              {confirmingDelete ? (
                                <button
                                  type="button"
                                  disabled={itemBusy}
                                  onClick={() => setConfirmingDeleteItemId(null)}
                                  className="text-[10px] font-bold text-muted underline underline-offset-2"
                                >
                                  Keep it
                                </button>
                              ) : null}
                            </div>
                          </>
                        )}
                            </li>
                          )
                        })}
                      </ol>
                    </section>
                  ))}
                </div>
              )}

              {addOpen ? (
                <form
                  onSubmit={handleAddItem}
                  noValidate
                  className="mt-4 rounded-2xl border border-line bg-surface p-4"
                >
                  <h3 className="text-[14px] font-extrabold tracking-[-0.02em]">New activity</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="add-item-title" className="field-label">Title</label>
                      <input id="add-item-title" type="text" value={addForm.title} onChange={(e) => setAddForm((f) => ({ ...f, title: e.target.value }))} placeholder="Sunrise hike" className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-day" className="field-label">Day</label>
                      <input id="add-item-day" type="number" min="1" value={addForm.dayNumber} onChange={(e) => setAddForm((f) => ({ ...f, dayNumber: e.target.value }))} className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-time" className="field-label">Time (optional)</label>
                      <input id="add-item-time" type="time" value={addForm.startTime} onChange={(e) => setAddForm((f) => ({ ...f, startTime: e.target.value }))} className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-location" className="field-label">Location (optional)</label>
                      <input id="add-item-location" type="text" value={addForm.location} onChange={(e) => setAddForm((f) => ({ ...f, location: e.target.value }))} className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-cost" className="field-label">Cost (৳, optional)</label>
                      <input id="add-item-cost" type="number" min="0" value={addForm.cost} onChange={(e) => setAddForm((f) => ({ ...f, cost: e.target.value }))} className="field-control" />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="add-item-notes" className="field-label">Notes (optional)</label>
                      <textarea id="add-item-notes" value={addForm.notes} onChange={(e) => setAddForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className="w-full resize-y rounded-2xl border border-line bg-surface px-3.5 py-3 text-[14px] font-medium text-ink outline-none transition hover:border-pine/35 focus:border-pine focus:ring-4 focus:ring-pine/8" />
                    </div>
                  </div>
                  {addError ? (
                    <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {addError}
                    </p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="submit" disabled={addSaving} className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                      {addSaving ? 'Adding…' : 'Add activity'}
                    </button>
                    <button type="button" disabled={addSaving} onClick={() => setAddOpen(false)} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="flex h-full flex-col rounded-[1.75rem] bg-forest p-6 text-cream shadow-soft sm:p-8">
              <span className="eyebrow text-lime">Budget</span>
              <h2 className="mt-2 text-[20px] font-extrabold tracking-[-0.03em]">
                Estimated breakdown
              </h2>

              {budgetItems.length === 0 ? (
                <p className="mt-5 rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-[12px] leading-relaxed text-cream/60">
                  No budget items were saved with this trip.
                </p>
              ) : (
                <ul className="mt-5">
                  {budgetItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-b border-white/10 py-2.5 text-[12.5px]"
                    >
                      <span className="capitalize text-cream/60">
                        {item.label ?? item.category}
                      </span>
                      <span className="font-bold tabular-nums">{taka(Number(item.amount))}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
                <span className="text-[10px] font-bold tracking-[0.12em] text-cream/75 uppercase">
                  Estimated total
                </span>
                <span className="text-[20px] font-extrabold tabular-nums">
                  {taka(estimatedTotal)}
                </span>
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-cream/70">
                About {taka(perPerson)} per traveller. Sample estimate — no live availability
                checked.
              </p>

              <Link to="/plan-trip" className="btn btn-lime btn-sm mt-5 w-full">
                Adjust and plan again
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-6 rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="eyebrow text-accent">Local guides</span>
                <h2 className="mt-2 text-[20px] font-extrabold tracking-[-0.03em]">
                  Guide bookings for this trip
                </h2>
                <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
                  Accepted guide fees are added to this trip&apos;s budget automatically.
                </p>
              </div>
              <Link to="/guides" className="btn btn-dark btn-sm w-fit">
                Find a guide
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {guideBookings.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-dashed border-line bg-canvas/45 px-4 py-3.5 text-[12px] leading-relaxed text-muted">
                No guide requests for this trip yet. Browse verified local guides and attach a
                booking to this trip.
              </p>
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {guideBookings.map((booking) => {
                  const guide = Array.isArray(booking.guide) ? booking.guide[0] : booking.guide
                  return (
                    <article
                      key={booking.id}
                      className="rounded-2xl border border-line/80 bg-canvas/35 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          {guide?.profile_photo_url ? (
                            <img
                              src={guide.profile_photo_url}
                              alt=""
                              className="h-9 w-9 rounded-full object-cover ring-1 ring-line"
                            />
                          ) : (
                            <span className="grid h-9 w-9 place-items-center rounded-full bg-surface text-[11px] font-extrabold text-accent ring-1 ring-line">
                              {guideName(booking).slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <div>
                            <Link
                              to={`/guides/${booking.guide_id}`}
                              className="text-[13px] font-extrabold tracking-[-0.02em] hover:text-accent"
                            >
                              {guideName(booking)}
                            </Link>
                            <p className="text-[10px] text-muted">
                              {booking.service_title ?? 'Guide service'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.08em] uppercase ${bookingStatusTone(booking.status)}`}
                        >
                          {bookingStatusLabel(booking.status)}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                        <p className="text-[10.5px] text-muted">
                          {formatRange(booking.start_date, booking.end_date)}
                        </p>
                        <p className="text-[12px] font-extrabold tabular-nums">
                          {taka(Number(booking.agreed_price_bdt))}
                        </p>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </Reveal>

        <Reveal>
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] leading-relaxed text-muted">
              This trip is saved to your account. Reopen it from Saved trips any time.
            </p>
            <Link to="/destinations" className="btn btn-light btn-sm w-fit">
              Browse destinations
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <Modal
          open={deleteOpen}
          onClose={() => {
            if (!deleting) setDeleteOpen(false)
          }}
          title="Delete this trip?"
          description="This removes the trip, its itinerary, and its budget breakdown from your account. This cannot be undone."
        >
          {deleteError ? (
            <p className="mb-4 rounded-xl bg-clay/10 px-3 py-2 text-[12px] leading-relaxed text-clay">
              {deleteError}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
              className="btn btn-light btn-sm"
            >
              Keep trip
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="btn btn-dark btn-sm disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {deleting ? 'Deleting…' : 'Delete trip'}
            </button>
          </div>
        </Modal>
        </div>
      </div>
    </section>
  )
}
