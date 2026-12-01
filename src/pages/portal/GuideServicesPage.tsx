import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Clock,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GuideServiceForm } from '../../components/guide/GuideServiceForm'
import { PortalLoading } from '../../components/RequireRole'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../context/auth'
import { useMyGuideProfile } from '../../hooks/useMyGuideProfile'
import { usePageMeta } from '../../hooks/usePageMeta'
import { verificationLabel, verificationTone } from '../../lib/guides'
import {
  createGuideService,
  deleteGuideService,
  fetchGuideServices,
  formatBdt,
  pricingTypeLabel,
  setGuideServiceActive,
  updateGuideService,
} from '../../lib/guideServices'
import type { GuideService, GuideServicePayload } from '../../lib/guideServices'

export function GuideServicesPage() {
  usePageMeta({ title: 'Guide services', noindex: true })

  const { user } = useAuth()
  const { profile, loading, error } = useMyGuideProfile(user?.id)
  const { notify } = useToast()

  const [services, setServices] = useState<GuideService[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editor, setEditor] = useState<'new' | GuideService | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    if (!profile) return

    let active = true

    fetchGuideServices(profile.id).then((result) => {
      if (!active) return
      setServices(result.data)
      setServicesError(result.error ?? '')
      setServicesLoading(false)
    })

    return () => {
      active = false
    }
  }, [profile, reloadKey])

  if (loading || (profile && servicesLoading)) {
    return <PortalLoading label="Loading your services" />
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] bg-clay/10 p-5 text-[13px] leading-relaxed text-clay">
        <AlertCircle className="mb-2 h-5 w-5" aria-hidden="true" />
        {error}
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] border border-line bg-white p-6 shadow-card sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-forest">
          <BadgeCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-[24px] leading-tight font-extrabold tracking-[-0.04em]">
          Create your guide profile first.
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Services attach to your guide profile. Once your profile exists, you can add pricing
          and availability here.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/guide/apply" className="btn btn-dark btn-sm">
            Start guide application
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link to="/guide/profile" className="btn btn-light btn-sm">
            Guide profile
          </Link>
        </div>
      </div>
    )
  }

  const approved = profile.verification_status === 'approved'
  const guideId = profile.id
  const activeServices = services.filter((service) => service.is_active)
  const startingPrice = activeServices.reduce<number | null>(
    (lowest, service) =>
      lowest === null || service.price_bdt < lowest ? service.price_bdt : lowest,
    null,
  )

  function refreshServices() {
    setServicesLoading(true)
    setReloadKey((value) => value + 1)
  }

  function startNew() {
    setFormError('')
    setEditor('new')
  }

  function startEdit(service: GuideService) {
    setFormError('')
    setEditor(service)
  }

  async function handleSubmit(payload: GuideServicePayload) {
    if (!editor) return

    setSaving(true)
    setFormError('')

    const result =
      editor === 'new'
        ? await createGuideService(guideId, payload)
        : await updateGuideService(editor.id, payload)

    setSaving(false)

    if (result.error) {
      setFormError(result.error)
      return
    }

    notify(editor === 'new' ? 'Service added.' : 'Service updated.')
    setEditor(null)
    refreshServices()
  }

  async function toggleService(service: GuideService) {
    setServicesError('')
    setBusyId(service.id)
    const result = await setGuideServiceActive(service.id, !service.is_active)
    setBusyId(null)

    if (result.error || !result.data) {
      setServicesError(result.error ?? 'Could not update this service.')
      return
    }

    setServices((current) =>
      current.map((item) => (item.id === service.id ? result.data : item)),
    )
    notify(service.is_active ? 'Service hidden.' : 'Service shown.')
  }

  async function removeService(service: GuideService) {
    if (!window.confirm(`Delete “${service.title}”?`)) return

    setServicesError('')
    setBusyId(service.id)
    const result = await deleteGuideService(service.id)
    setBusyId(null)

    if (result.error) {
      setServicesError(result.error)
      return
    }

    setServices((current) => current.filter((item) => item.id !== service.id))
    notify('Service deleted.')
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-pine">Services and pricing</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Set your <span className="serif-accent text-pine">rate.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Create clear offers with BDT pricing, group limits, and what is included. Travellers
            see active services on your public profile.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex w-fit rounded-full px-3 py-1.5 text-[9.5px] font-bold tracking-[0.12em] uppercase ${verificationTone(profile.verification_status)}`}
          >
            {verificationLabel(profile.verification_status)}
          </span>
          {approved ? (
            <Link to={`/guides/${guideId}`} className="btn btn-light btn-sm w-fit">
              View public profile
            </Link>
          ) : null}
        </div>
      </div>

      {!approved ? (
        <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-line bg-white px-4 py-3.5 text-[12px] leading-relaxed text-muted shadow-card sm:flex-row sm:items-center sm:justify-between">
          <span>
            You can prepare services now, but they stay hidden from travellers until your guide
            profile is approved.
          </span>
          <Link to="/guide/verification" className="btn btn-light btn-sm shrink-0">
            Verification
          </Link>
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <SummaryStat label="Services" value={String(services.length)} icon={CalendarDays} />
        <SummaryStat label="Active" value={String(activeServices.length)} icon={Eye} />
        <SummaryStat
          label="Starting price"
          value={startingPrice === null ? 'Not set' : formatBdt(startingPrice)}
          icon={BadgeCheck}
        />
      </div>

      {servicesError ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {servicesError}
          </span>
          <button
            type="button"
            onClick={refreshServices}
            className="font-bold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : null}

      {editor ? (
        <div className="mt-5">
          <GuideServiceForm
            key={editor === 'new' ? 'new' : editor.id}
            initial={editor === 'new' ? null : editor}
            saving={saving}
            error={formError}
            onCancel={() => {
              setEditor(null)
              setFormError('')
            }}
            onSubmit={handleSubmit}
          />
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Your services</h2>
          <p className="mt-1 text-[11.5px] text-muted">
            Booking requests arrive in the next phase. Prices are not charged online.
          </p>
        </div>
        {!editor ? (
          <button type="button" onClick={startNew} className="btn btn-dark btn-sm">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add service
          </button>
        ) : null}
      </div>

      {services.length === 0 && !editor && !servicesError ? (
        <div className="mt-4 rounded-[1.5rem] border border-dashed border-line bg-white/60 p-8 text-center sm:p-10">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-lime-soft text-forest">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-[18px] font-extrabold tracking-[-0.035em]">
            No services yet.
          </h3>
          <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
            Add your first offer so travellers can see what you guide and what it costs.
          </p>
          <button type="button" onClick={startNew} className="btn btn-dark btn-sm mt-5">
            Add your first service
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-4">
          {services.map((service) => {
            const busy = busyId === service.id
            const publicState = service.is_active
              ? approved
                ? 'Live'
                : 'Pending approval'
              : 'Hidden'

            return (
              <article
                key={service.id}
                className="rounded-[1.5rem] border border-line bg-white p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[16px] font-extrabold tracking-[-0.03em]">
                        {service.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[8.5px] font-bold tracking-[0.1em] uppercase ${
                          publicState === 'Live'
                            ? 'bg-lime-soft text-forest'
                            : publicState === 'Hidden'
                              ? 'bg-sand/60 text-ink'
                              : 'bg-cream text-muted ring-1 ring-line'
                        }`}
                      >
                        {publicState}
                      </span>
                    </div>
                    <p className="mt-1 inline-flex flex-wrap items-center gap-2 text-[10.5px] text-muted">
                      <span>{pricingTypeLabel(service.pricing_type)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {durationText(service)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        {service.min_people}–{service.max_people} travellers
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[20px] leading-none font-extrabold tracking-[-0.04em]">
                      {formatBdt(service.price_bdt)}
                    </p>
                    <p className="mt-1 text-[9px] font-bold tracking-[0.1em] text-muted uppercase">
                      {pricingTypeLabel(service.pricing_type)}
                    </p>
                  </div>
                </div>

                {service.description ? (
                  <p className="mt-3 text-[12.5px] leading-relaxed text-ink/75">
                    {service.description}
                  </p>
                ) : null}

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <TagList title="Included" items={service.included} tone="lime" />
                  <TagList title="Not included" items={service.excluded} tone="clay" />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-3.5">
                  <p className="text-[10.5px] text-muted">
                    {service.is_active
                      ? approved
                        ? 'Visible on your public profile.'
                        : 'Ready to go live after approval.'
                      : 'Hidden from travellers.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleService(service)}
                      disabled={busy}
                      className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {service.is_active ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {service.is_active ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(service)}
                      disabled={busy}
                      className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeService(service)}
                      disabled={busy}
                      className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-[1.5rem] bg-forest p-5 text-cream shadow-soft sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-[14px] font-extrabold tracking-[-0.03em]">Set your available dates.</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-cream/65">
            Travellers will see your next open date once bookings are live.
          </p>
        </div>
        <Link to="/guide/availability" className="btn btn-lime btn-sm shrink-0">
          Availability
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

function durationText(service: GuideService) {
  if (service.duration_hours === null) return 'Flexible duration'
  const hours = Number(service.duration_hours)
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`
}

function SummaryStat({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: LucideIcon
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-pine">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[9.5px] font-bold tracking-[0.12em] text-muted uppercase">{label}</p>
        <p className="mt-1 text-[14px] leading-none font-extrabold tracking-[-0.03em]">{value}</p>
      </div>
    </div>
  )
}

function TagList({
  title,
  items,
  tone,
}: {
  title: string
  items: string[]
  tone: 'lime' | 'clay'
}) {
  return (
    <div>
      <p className="text-[9.5px] font-bold tracking-[0.12em] text-muted uppercase">{title}</p>
      {items.length === 0 ? (
        <p className="mt-1.5 text-[11px] text-muted">Not listed</p>
      ) : (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item}
              className={`rounded-full px-2.5 py-1 text-[9.5px] font-bold ${
                tone === 'lime' ? 'bg-lime-soft text-forest' : 'bg-clay/10 text-clay'
              }`}
            >
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
