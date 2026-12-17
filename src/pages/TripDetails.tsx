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
import { bookingStatusText, budgetItemText, resolve, statusText, useLanguage } from '../context/language'
import type { Lang } from '../context/language'
import { origins } from '../data/destinations'
import { useDestinations } from '../hooks/useDestinations'
import { usePageMeta } from '../hooks/usePageMeta'
import { bookingStatusTone } from '../lib/bookings'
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

function guideName(booking: TripGuideBooking, lang: Lang) {
  const guide = Array.isArray(booking.guide) ? booking.guide[0] : booking.guide
  return guide?.display_name ?? resolve('trip.localGuide', lang)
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

function destinationName(trip: TripRecord, lang: Lang) {
  if (Array.isArray(trip.destinations)) {
    return trip.destinations[0]?.name ?? resolve('trip.destinationNotSet', lang)
  }
  return trip.destinations?.name ?? resolve('trip.destinationNotSet', lang)
}

function formatDate(iso: string | null, lang: Lang) {
  if (!iso) return resolve('trip.notSet', lang)
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatRange(start: string | null, end: string | null, lang: Lang) {
  if (!start && !end) return resolve('trip.datesNotSet', lang)
  if (start && end) return `${formatDate(start, lang)} – ${formatDate(end, lang)}`
  return formatDate(start ?? end, lang)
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
  const { lang, t } = useLanguage()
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
      notify(t('trip.tripUpdated'))
    } finally {
      setEditSaving(false)
    }
  }

  usePageMeta({
    title: trip?.title ?? t('trip.metaTitle'),
    description: trip
      ? lang === 'bn'
        ? `${destinationName(trip, lang)} ${t('trip.metaPlanFor')} ${t('trip.metaPlanTail')}`
        : `${t('trip.metaPlanFor')} ${destinationName(trip, lang)}: ${t('trip.metaPlanTail')}`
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
        setError(t('trip.loadError'))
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
  }, [id, userId, reloadKey, t])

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

    notify(t('trip.tripDeleted'))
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
      setItemError(t('trip.refreshOrderError'))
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
      notify(t('trip.activityUpdated'))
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
      notify(t('trip.activityRemoved'))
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
        setAddError(result.error ?? t('trip.activityAddError'))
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
      notify(t('trip.activityAdded'))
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
        setAssistantError(t('trip.signInAgain'))
        return
      }

      const destination = destinationName(trip, lang)
      const result = await requestAssistantPlan(
        {
          destination: destination === resolve('trip.destinationNotSet', lang) ? trip.title : destination,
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
      notify(t('trip.suggestedAdded'))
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
            <h1 className="text-[22px] font-extrabold tracking-[-0.03em]">{t('trip.notLoadedTitle')}</h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">{error}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setReloadKey((value) => value + 1)}
                className="btn btn-dark btn-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {t('trip.tryAgain')}
              </button>
              <Link to="/saved-trips" className="btn btn-light btn-sm">
                {t('trip.backToSaved')}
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
              {t('trip.notInAccount')}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {t('trip.notInAccountBody')}
            </p>
            <Link to="/saved-trips" className="btn btn-dark btn-sm mt-6">
              {t('trip.backToSaved')}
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
  const place = destinationName(trip, lang)

  const stats = [
    { label: t('trip.destination'), value: place, icon: MapPin },
    { label: t('trip.dates'), value: formatRange(trip.start_date, trip.end_date, lang), icon: CalendarDays },
    {
      label: t('trip.travellers'),
      value: `${trip.travellers} ${t(trip.travellers === 1 ? 'trip.person' : 'trip.people')}`,
      icon: Users,
    },
    { label: t('trip.estimatedTotal'), value: taka(estimatedTotal), icon: Wallet },
  ]

  const buildSummary = () => {
    const lines = [
      'TRIPMATE BANGLADESH',
      trip.title,
      '',
      `${t('trip.destination')}: ${place}`,
      `${t('trip.dates')}: ${formatRange(trip.start_date, trip.end_date, lang)}`,
      `${t('trip.travellers')}: ${trip.travellers}`,
      `${t('trip.estimatedTotal')}: ${taka(estimatedTotal)} (${taka(perPerson)} ${t('trip.perPerson')})`,
    ]

    if (trip.notes) lines.push(`${t('trip.notes')}: ${trip.notes}`)

    if (itinerary.length > 0) {
      lines.push('', t('trip.itineraryShare'))
      for (const item of itinerary) {
        const location = item.location ? ` — ${item.location}` : ''
        const cost = item.cost ? ` (${taka(Number(item.cost))})` : ''
        lines.push(`${t('trip.dayWord')} ${item.day_number}: ${item.title}${location}${cost}`)
      }
    }

    if (guideBookings.length > 0) {
      lines.push('', t('trip.localGuidesShare'))
      for (const booking of guideBookings) {
        lines.push(
          `${guideName(booking, lang)} — ${booking.service_title ?? t('trip.guideService')} (${bookingStatusText(booking.status, lang)}): ${taka(Number(booking.agreed_price_bdt))}`,
        )
      }
    }

    if (budgetItems.length > 0) {
      lines.push('', t('trip.budgetShare'))
      for (const item of budgetItems) {
        lines.push(`${budgetItemText(item.category, item.label ?? null, lang)}: ${taka(Number(item.amount))}`)
      }
      lines.push(`${t('trip.total')}: ${taka(estimatedTotal)}`)
    }

    lines.push('', t('trip.sampleNote'))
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
      notify(t('trip.copied'))
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      notify(t('trip.shareFailed'))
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
            {place} · {formatRange(trip.start_date, trip.end_date, lang)} · {trip.travellers}{' '}
            {t(trip.travellers === 1 ? 'trip.person' : 'trip.people')}
          </p>
          {trip.notes ? <p className="mt-3 text-[12px] text-muted">{trip.notes}</p> : null}

          <table className="mt-6 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr>
                <th className="border-b border-line pb-2 font-bold">{t('trip.dayWord')}</th>
                <th className="border-b border-line pb-2 font-bold">{t('trip.plan')}</th>
                <th className="border-b border-line pb-2 text-right font-bold">{t('trip.cost')}</th>
              </tr>
            </thead>
            <tbody>
              {itinerary.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-3 text-muted">
                    {t('trip.noItineraryItems')}
                  </td>
                </tr>
              ) : (
                itinerary.map((item) => (
                  <tr key={item.id}>
                    <td className="border-b border-line/70 py-2 align-top">{t('trip.dayWord')} {item.day_number}</td>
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
            <h2 className="text-[13px] font-extrabold">{t('trip.budget')}</h2>
            <table className="mt-2 w-full border-collapse text-left text-[12px]">
              <tbody>
                {budgetItems.map((item) => (
                  <tr key={item.id}>
                    <td className="border-b border-line/70 py-1.5 capitalize">
                      {budgetItemText(item.category, item.label ?? null, lang)}
                    </td>
                    <td className="border-b border-line/70 py-1.5 text-right">
                      {taka(Number(item.amount))}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-2 font-extrabold">{t('trip.estimatedTotal')}</td>
                  <td className="pt-2 text-right font-extrabold">{taka(estimatedTotal)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2 text-[10.5px] text-muted">
              {t('trip.about')} {taka(perPerson)} {t('trip.perTraveller')}. {t('trip.sampleNote')}
            </p>
          </div>
        </div>

        <div className="print:hidden">
          <Reveal>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted">
              <li>
                <Link to="/saved-trips" className="transition hover:text-brand">
                  {t('nav.savedTrips')}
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
                {statusText(trip.status, lang)}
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
                  {formatRange(trip.start_date, trip.end_date, lang)}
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
                {t('trip.editTrip')}
              </button>
              <Link to="/saved-trips" className="btn btn-light btn-sm">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {t('nav.savedTrips')}
              </Link>
              <Link to="/plan-trip" className="btn btn-dark btn-sm">
                {t('trip.planAnother')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button type="button" onClick={handleShare} className="btn btn-light btn-sm">
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('trip.share')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn btn-light btn-sm"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                {t('trip.print')}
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
                {t('trip.delete')}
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
            <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">{t('trip.editTrip')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-title" className="field-label">{t('trip.titleLabel')}</label>
                <input
                  id="edit-title"
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-destination" className="field-label">{t('trip.destination')}</label>
                <select
                  id="edit-destination"
                  value={editForm.destinationId}
                  onChange={(e) => setEditForm((f) => ({ ...f, destinationId: e.target.value }))}
                  className="field-control"
                >
                  <option value="">{t('trip.noDestination')}</option>
                  {destinations.map((d) => (
                    <option key={d.dbId} value={d.dbId}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-muted">
                  {t('trip.destHint')}
                </p>
              </div>
              <div>
                <label htmlFor="edit-origin" className="field-label">{t('search.origin')}</label>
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
                <label htmlFor="edit-status" className="field-label">{t('trip.statusLabel')}</label>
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
                      {statusText(status, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-start" className="field-label">{t('trip.startDate')}</label>
                <input
                  id="edit-start"
                  type="date"
                  value={editForm.startDate}
                  onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-end" className="field-label">{t('trip.endDate')}</label>
                <input
                  id="edit-end"
                  type="date"
                  value={editForm.endDate}
                  onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-travellers" className="field-label">{t('trip.travellers')}</label>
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
                <label htmlFor="edit-notes" className="field-label">{t('trip.notes')}</label>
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
                {editSaving ? t('trip.saving') : t('trip.saveChanges')}
              </button>
              <button
                type="button"
                disabled={editSaving}
                onClick={() => setEditOpen(false)}
                className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70"
              >
                {t('trip.cancel')}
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
                  <span className="eyebrow text-accent">{t('trip.dayByDay')}</span>
                  <h2 className="mt-2 text-[20px] font-extrabold tracking-[-0.03em]">
                    {t('trip.yourItinerary')}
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
                    {assistantLoading ? t('trip.thinking') : t('trip.suggestPlan')}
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
                    {t('trip.addActivity')}
                  </button>
                </div>
              </div>

              {assistantOpen ? (
                <div className="mt-5 rounded-2xl border border-line bg-canvas/60 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12.5px] font-extrabold tracking-[-0.01em]">
                      {t('trip.suggestedPlan')}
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
                      {t('trip.discard')}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    {t('trip.suggestedNote')}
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
                                aria-label={`${t('trip.addWord')} ${item.title} ${t('trip.toItinerary')}`}
                                className="accent-accent mt-0.5 h-4 w-4 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                              />
                              <span>
                                <span className="block text-[12.5px] font-extrabold">
                                  <span className="mr-2 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                                    {t('trip.dayWord')} {item.dayNumber}
                                  </span>
                                  {item.title}
                                </span>
                                <span className="mt-0.5 block text-[11px] text-muted">
                                  {[item.startTime, item.location, item.cost != null ? taka(item.cost) : null]
                                    .filter(Boolean)
                                    .join(' · ') || t('trip.timeCostNotSet')}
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
                            ? t('trip.adding')
                            : `${t('trip.addWord')} ${assistantSelected.length} ${t('trip.toItinerary')}`}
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
                          {t('trip.discard')}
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
                  {t('trip.noActivities')}
                </p>
              ) : (
                <div className="mt-5 space-y-5">
                  {groupItineraryByDay(itinerary).map((group) => (
                    <section key={group.day} aria-label={`${t('trip.dayWord')} ${group.day}`}>
                      <h3 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-muted uppercase">
                        <span className="grid h-6 min-w-6 place-items-center rounded-full bg-forest px-1.5 text-[10px] font-extrabold text-lime">
                          D{group.day}
                        </span>
                        {t('trip.dayWord')} {group.day}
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
                                <label htmlFor={`item-title-${item.id}`} className="field-label">{t('trip.titleLabel')}</label>
                                <input id={`item-title-${item.id}`} type="text" value={itemForm.title} onChange={(e) => setItemForm((f) => ({ ...f, title: e.target.value }))} className="field-control" />
                              </div>
                              <div>
                                <label htmlFor={`item-time-${item.id}`} className="field-label">{t('trip.timeOptional')}</label>
                                <input id={`item-time-${item.id}`} type="time" value={itemForm.startTime} onChange={(e) => setItemForm((f) => ({ ...f, startTime: e.target.value }))} className="field-control" />
                              </div>
                              <div>
                                <label htmlFor={`item-cost-${item.id}`} className="field-label">{t('trip.costOptional')}</label>
                                <input id={`item-cost-${item.id}`} type="number" min="0" value={itemForm.cost} onChange={(e) => setItemForm((f) => ({ ...f, cost: e.target.value }))} className="field-control" />
                              </div>
                              <div className="sm:col-span-2">
                                <label htmlFor={`item-location-${item.id}`} className="field-label">{t('trip.locationOptional')}</label>
                                <input id={`item-location-${item.id}`} type="text" value={itemForm.location} onChange={(e) => setItemForm((f) => ({ ...f, location: e.target.value }))} className="field-control" />
                              </div>
                              <div className="sm:col-span-2">
                                <label htmlFor={`item-notes-${item.id}`} className="field-label">{t('trip.notesOptional')}</label>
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
                                {itemBusy ? t('trip.saving') : t('trip.saveActivity')}
                              </button>
                              <button type="button" disabled={itemBusy} onClick={() => { setEditingItemId(null); setItemError('') }} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                                {t('trip.cancel')}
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
                                aria-label={`${t('trip.moveWord')} ${item.title} ${t('trip.upWord')}`}
                                className="grid h-8 w-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={itemBusy || siblingIndex >= siblings.length - 1}
                                onClick={() => void handleMoveItem(item, 'down')}
                                aria-label={`${t('trip.moveWord')} ${item.title} ${t('trip.downWord')}`}
                                className="grid h-8 w-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={itemBusy}
                                onClick={() => startEditItem(item)}
                                aria-label={`${t('trip.editWord')} ${item.title}`}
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
                                  {t('trip.confirmRemove')}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={itemBusy}
                                  onClick={() => setConfirmingDeleteItemId(item.id)}
                                  aria-label={`${t('trip.removeWord')} ${item.title}`}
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
                                  {t('trip.keepIt')}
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
                  <h3 className="text-[14px] font-extrabold tracking-[-0.02em]">{t('trip.newActivity')}</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="add-item-title" className="field-label">{t('trip.titleLabel')}</label>
                      <input id="add-item-title" type="text" value={addForm.title} onChange={(e) => setAddForm((f) => ({ ...f, title: e.target.value }))} placeholder={t('trip.placeholderHike')} className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-day" className="field-label">{t('trip.dayWord')}</label>
                      <input id="add-item-day" type="number" min="1" value={addForm.dayNumber} onChange={(e) => setAddForm((f) => ({ ...f, dayNumber: e.target.value }))} className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-time" className="field-label">{t('trip.timeOptional')}</label>
                      <input id="add-item-time" type="time" value={addForm.startTime} onChange={(e) => setAddForm((f) => ({ ...f, startTime: e.target.value }))} className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-location" className="field-label">{t('trip.locationOptional')}</label>
                      <input id="add-item-location" type="text" value={addForm.location} onChange={(e) => setAddForm((f) => ({ ...f, location: e.target.value }))} className="field-control" />
                    </div>
                    <div>
                      <label htmlFor="add-item-cost" className="field-label">{t('trip.costOptional')}</label>
                      <input id="add-item-cost" type="number" min="0" value={addForm.cost} onChange={(e) => setAddForm((f) => ({ ...f, cost: e.target.value }))} className="field-control" />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="add-item-notes" className="field-label">{t('trip.notesOptional')}</label>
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
                      {addSaving ? t('trip.adding') : t('trip.addActivity')}
                    </button>
                    <button type="button" disabled={addSaving} onClick={() => setAddOpen(false)} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                      {t('trip.cancel')}
                    </button>
                  </div>
                </form>
              ) : null}
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="flex h-full flex-col rounded-[1.75rem] bg-forest p-6 text-cream shadow-soft sm:p-8">
              <span className="eyebrow text-lime">{t('trip.budget')}</span>
              <h2 className="mt-2 text-[20px] font-extrabold tracking-[-0.03em]">
                {t('trip.estimatedBreakdown')}
              </h2>

              {budgetItems.length === 0 ? (
                <p className="mt-5 rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-[12px] leading-relaxed text-cream/60">
                  {t('trip.noBudgetItems')}
                </p>
              ) : (
                <ul className="mt-5">
                  {budgetItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-b border-white/10 py-2.5 text-[12.5px]"
                    >
                      <span className="capitalize text-cream/60">
                        {budgetItemText(item.category, item.label ?? null, lang)}
                      </span>
                      <span className="font-bold tabular-nums">{taka(Number(item.amount))}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
                <span className="text-[10px] font-bold tracking-[0.12em] text-cream/75 uppercase">
                  {t('trip.estimatedTotal')}
                </span>
                <span className="text-[20px] font-extrabold tabular-nums">
                  {taka(estimatedTotal)}
                </span>
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-cream/70">
                {t('trip.about')} {taka(perPerson)} {t('trip.perTraveller')}. {t('trip.sampleNote')}
              </p>

              <Link to="/plan-trip" className="btn btn-lime btn-sm mt-5 w-full">
                {t('trip.adjustPlanAgain')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-6 rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="eyebrow text-accent">{t('trip.localGuides')}</span>
                <h2 className="mt-2 text-[20px] font-extrabold tracking-[-0.03em]">
                  {t('trip.guideBookingsTitle')}
                </h2>
                <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
                  {t('trip.guideBookingsNote')}
                </p>
              </div>
              <Link to="/guides" className="btn btn-dark btn-sm w-fit">
                {t('trip.findGuide')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {guideBookings.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-dashed border-line bg-canvas/45 px-4 py-3.5 text-[12px] leading-relaxed text-muted">
                {t('trip.noGuideRequests')}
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
                              {guideName(booking, lang).slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <div>
                            <Link
                              to={`/guides/${booking.guide_id}`}
                              className="text-[13px] font-extrabold tracking-[-0.02em] hover:text-accent"
                            >
                              {guideName(booking, lang)}
                            </Link>
                            <p className="text-[10px] text-muted">
                              {booking.service_title ?? t('trip.guideService')}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.08em] uppercase ${bookingStatusTone(booking.status)}`}
                        >
                          {bookingStatusText(booking.status, lang)}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                        <p className="text-[10.5px] text-muted">
                          {formatRange(booking.start_date, booking.end_date, lang)}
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
              {t('trip.savedNote')}
            </p>
            <Link to="/destinations" className="btn btn-light btn-sm w-fit">
              {t('hero.browseDestinations')}
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <Modal
          open={deleteOpen}
          onClose={() => {
            if (!deleting) setDeleteOpen(false)
          }}
          title={t('trip.deleteTitle')}
          description={t('trip.deleteDesc')}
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
              {t('trip.keepTrip')}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="btn btn-dark btn-sm disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {deleting ? t('trip.deleting') : t('trip.deleteTrip')}
            </button>
          </div>
        </Modal>
        </div>
      </div>
    </section>
  )
}
