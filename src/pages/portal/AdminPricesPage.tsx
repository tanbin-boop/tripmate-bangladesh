import {
  AlertCircle,
  BadgeCheck,
  Pencil,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../context/auth'
import { origins } from '../../data/destinations'
import { usePageMeta } from '../../hooks/usePageMeta'
import { fetchAdminDestinations } from '../../lib/content'
import type { AdminDestination } from '../../lib/content'
import {
  createPriceRecord,
  fetchAdminPrices,
  setPriceActive,
  setPriceVerification,
  updatePriceRecord,
  validatePriceInput,
} from '../../lib/prices'
import type {
  PriceCategory,
  PriceFormInput,
  PriceRecord,
  PriceSourceType,
  PriceUnit,
  PriceVerification,
} from '../../lib/prices'
import { formatBdt } from '../../lib/guideServices'

const CATEGORIES: PriceCategory[] = [
  'transport',
  'accommodation',
  'food',
  'local_transport',
  'attractions',
  'activities',
  'guide_service',
  'other',
]

const UNITS: PriceUnit[] = [
  'per_person',
  'per_person_round_trip',
  'per_room_night',
  'per_person_night',
  'per_person_day',
  'per_trip',
  'per_group',
]

const SOURCE_TYPES: PriceSourceType[] = [
  'admin_verified',
  'official',
  'provider_quote',
  'community',
  'historical',
  'fixture',
]

const STATUSES: PriceVerification[] = ['verified', 'sample', 'pending', 'outdated', 'rejected']

const emptyForm: PriceFormInput = {
  category: 'transport',
  subcategory: '',
  origin: 'Dhaka',
  destinationSlug: '',
  providerName: '',
  title: '',
  amountBdt: '',
  unit: 'per_person',
  peopleCovered: '1',
  typicalHours: '',
  comfortLevel: '',
  sourceType: 'admin_verified',
  sourceName: '',
  sourceRef: '',
  expiresAt: '',
}

const STATUS_STYLES: Record<PriceVerification, string> = {
  verified: 'bg-lime-soft text-brand',
  sample: 'bg-canvas text-muted ring-1 ring-line',
  pending: 'bg-warning-soft text-warning',
  outdated: 'bg-clay/10 text-clay',
  rejected: 'bg-clay/10 text-clay',
}

function unitLabel(unit: PriceUnit): string {
  switch (unit) {
    case 'per_person':
      return '/ person'
    case 'per_person_round_trip':
      return '/ person round trip'
    case 'per_room_night':
      return '/ room / night'
    case 'per_person_night':
      return '/ person / night'
    case 'per_person_day':
      return '/ person / day'
    case 'per_trip':
      return 'per trip'
    case 'per_group':
      return '/ group'
  }
}

export function AdminPricesPage() {
  usePageMeta({ title: 'Price management', noindex: true })

  const { user } = useAuth()
  const { notify } = useToast()
  const [prices, setPrices] = useState<PriceRecord[]>([])
  const [destinations, setDestinations] = useState<AdminDestination[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterDestination, setFilterDestination] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<PriceFormInput>(emptyForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const destinationName = useCallback(
    (slug: string | null) => destinations.find((d) => d.slug === slug)?.name ?? slug ?? '—',
    [destinations],
  )

  const loadPrices = useCallback(
    async (filters: { destination: string; category: string; status: string }) => {
      setLoading(true)
      const result = await fetchAdminPrices({
        destinationSlug: filters.destination || undefined,
        category: filters.category || undefined,
        verificationStatus: filters.status || undefined,
      })
      setPrices(result.data)
      setError(result.error ?? '')
      setLoading(false)
    },
    [],
  )

  const refresh = useCallback(() => {
    void loadPrices({
      destination: filterDestination,
      category: filterCategory,
      status: filterStatus,
    })
  }, [loadPrices, filterDestination, filterCategory, filterStatus])

  useEffect(() => {
    let active = true
    void (async () => {
      const [priceResult, destinationResult] = await Promise.all([
        fetchAdminPrices({}),
        fetchAdminDestinations(),
      ])
      if (!active) return
      setPrices(priceResult.data)
      setError(priceResult.error ?? '')
      setDestinations(destinationResult.data ?? [])
      setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [])

  function updateField(key: keyof PriceFormInput, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(record: PriceRecord) {
    setEditingId(record.id)
    setForm({
      category: record.category,
      subcategory: record.subcategory ?? '',
      origin: record.origin ?? '',
      destinationSlug: record.destinationSlug ?? '',
      providerName: record.providerName ?? '',
      title: record.title,
      amountBdt: String(record.amountBdt),
      unit: record.unit,
      peopleCovered: String(record.peopleCovered),
      typicalHours: record.typicalHours != null ? String(record.typicalHours) : '',
      comfortLevel: record.comfortLevel != null ? String(record.comfortLevel) : '',
      sourceType: record.sourceType,
      sourceName: record.sourceName ?? '',
      sourceRef: record.sourceRef ?? '',
      expiresAt: record.expiresAt ?? '',
    })
    setFormError('')
    setFormOpen(true)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationError = validatePriceInput(form)
    if (validationError) {
      setFormError(validationError)
      return
    }
    setSaving(true)
    const result = editingId
      ? await updatePriceRecord(editingId, form)
      : await createPriceRecord(form, user?.id ?? '')
    setSaving(false)
    if (result.error) {
      setFormError(result.error)
      return
    }
    notify(editingId ? 'Price updated.' : 'Price added.')
    setFormOpen(false)
    void refresh()
  }

  async function runAction(action: () => Promise<{ error: string | null }>, success: string) {
    const result = await action()
    if (result.error) {
      notify(result.error)
      return
    }
    notify(success)
    void refresh()
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Admin · prices</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Price <span className="serif-accent text-accent">management.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Verified prices power the budget planners. Sample fixtures stay labelled until you
            replace them with checked fares.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void refresh()} className="btn btn-light btn-sm w-fit">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
          <button type="button" onClick={openCreate} className="btn btn-dark btn-sm w-fit">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add price
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="filter-destination" className="field-label">Destination</label>
          <select
            id="filter-destination"
            value={filterDestination}
            onChange={(e) => {
              const value = e.target.value
              setFilterDestination(value)
              void loadPrices({ destination: value, category: filterCategory, status: filterStatus })
            }}
            className="field-control mt-1.5"
          >
            <option value="">All destinations</option>
            {destinations.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-category" className="field-label">Category</label>
          <select
            id="filter-category"
            value={filterCategory}
            onChange={(e) => {
              const value = e.target.value
              setFilterCategory(value)
              void loadPrices({ destination: filterDestination, category: value, status: filterStatus })
            }}
            className="field-control mt-1.5"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-status" className="field-label">Status</label>
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) => {
              const value = e.target.value
              setFilterStatus(value)
              void loadPrices({ destination: filterDestination, category: filterCategory, status: value })
            }}
            className="field-control mt-1.5"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={() => void refresh()} className="font-bold underline underline-offset-2">
            Try again
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-5 grid gap-3">
          {[0, 1].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-[1.25rem] bg-surface/70" />
          ))}
        </div>
      ) : (
        <>
          {formOpen ? (
            <form
              onSubmit={handleSave}
              noValidate
              className="mt-5 rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">
                  {editingId ? 'Edit price' : 'Add price'}
                </h2>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  aria-label="Close form"
                  className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-muted transition hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="price-title" className="field-label">Title</label>
                  <input id="price-title" type="text" value={form.title} onChange={(e) => updateField('title', e.target.value)} placeholder="AC bus, Dhaka to Bandarban (one way)" className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-amount" className="field-label">Amount (BDT)</label>
                  <input id="price-amount" type="text" inputMode="numeric" value={form.amountBdt} onChange={(e) => updateField('amountBdt', e.target.value)} placeholder="850" className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-category" className="field-label">Category</label>
                  <select id="price-category" value={form.category} onChange={(e) => updateField('category', e.target.value)} className="field-control">
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="price-subcategory" className="field-label">Subcategory (optional)</label>
                  <input id="price-subcategory" type="text" value={form.subcategory} onChange={(e) => updateField('subcategory', e.target.value)} placeholder="bus, hostel…" className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-destination" className="field-label">Destination</label>
                  <select id="price-destination" value={form.destinationSlug} onChange={(e) => updateField('destinationSlug', e.target.value)} className="field-control">
                    <option value="">Not destination-specific</option>
                    {destinations.map((d) => (
                      <option key={d.slug} value={d.slug}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="price-origin" className="field-label">Origin (transport)</label>
                  <select id="price-origin" value={form.origin} onChange={(e) => updateField('origin', e.target.value)} className="field-control">
                    <option value="">Anywhere / local</option>
                    {origins.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="price-unit" className="field-label">Unit</label>
                  <select id="price-unit" value={form.unit} onChange={(e) => updateField('unit', e.target.value)} className="field-control">
                    {UNITS.map((u) => (
                      <option key={u} value={u}>{u.replaceAll('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="price-covered" className="field-label">People covered</label>
                  <input id="price-covered" type="text" inputMode="numeric" value={form.peopleCovered} onChange={(e) => updateField('peopleCovered', e.target.value)} className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-provider" className="field-label">Provider (optional)</label>
                  <input id="price-provider" type="text" value={form.providerName} onChange={(e) => updateField('providerName', e.target.value)} className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-source-type" className="field-label">Source type</label>
                  <select id="price-source-type" value={form.sourceType} onChange={(e) => updateField('sourceType', e.target.value)} className="field-control">
                    {SOURCE_TYPES.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="price-source-name" className="field-label">Source name</label>
                  <input id="price-source-name" type="text" value={form.sourceName} onChange={(e) => updateField('sourceName', e.target.value)} placeholder="BRTC fare chart 2025" className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-source-ref" className="field-label">Source reference (optional)</label>
                  <input id="price-source-ref" type="text" value={form.sourceRef} onChange={(e) => updateField('sourceRef', e.target.value)} placeholder="Document or URL reference" className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-hours" className="field-label">Typical hours (optional)</label>
                  <input id="price-hours" type="text" inputMode="decimal" value={form.typicalHours} onChange={(e) => updateField('typicalHours', e.target.value)} className="field-control" />
                </div>
                <div>
                  <label htmlFor="price-comfort" className="field-label">Comfort 1–5 (optional)</label>
                  <select id="price-comfort" value={form.comfortLevel} onChange={(e) => updateField('comfortLevel', e.target.value)} className="field-control">
                    <option value="">Not set</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="price-expires" className="field-label">Expires (optional)</label>
                  <input id="price-expires" type="date" value={form.expiresAt} onChange={(e) => updateField('expiresAt', e.target.value)} className="field-control" />
                </div>
              </div>

              {formError ? (
                <p role="alert" className="mt-4 rounded-2xl bg-clay/10 px-4 py-3 text-[12.5px] text-clay">
                  {formError}
                </p>
              ) : null}

              <div className="mt-5 flex flex-wrap gap-2">
                <button type="submit" disabled={saving} className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-60">
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add price'}
                </button>
                <button type="button" onClick={() => setFormOpen(false)} className="btn btn-light btn-sm">
                  Cancel
                </button>
              </div>
              {!editingId ? (
                <p className="mt-3 text-[11px] leading-relaxed text-muted">
                  Admin-added prices (except fixtures) are saved as verified with you as the verifier.
                </p>
              ) : null}
            </form>
          ) : null}

          <p className="mt-5 text-[12px] font-semibold text-muted">
            {prices.length} price{prices.length === 1 ? '' : 's'}
            {prices.some((p) => p.verificationStatus === 'pending')
              ? ' · pending submissions need a decision below'
              : ''}
          </p>

          <div className="mt-3 grid gap-3">
            {prices.map((record) => (
              <article
                key={record.id}
                className="flex flex-col gap-3 rounded-[1.25rem] border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-[14px] font-extrabold">{record.title}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] uppercase ${STATUS_STYLES[record.verificationStatus]}`}>
                      {record.verificationStatus}
                    </span>
                    {!record.isActive ? (
                      <span className="rounded-full bg-clay/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] text-clay uppercase">
                        inactive
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    {record.category.replace('_', ' ')}
                    {record.subcategory ? ` · ${record.subcategory}` : ''}
                    {' · '}
                    {record.origin ? `${record.origin} → ` : ''}
                    {destinationName(record.destinationSlug)}
                    {record.providerName ? ` · ${record.providerName}` : ''}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {record.sourceType.replace('_', ' ')}
                    {record.sourceName ? ` · ${record.sourceName}` : ''}
                    {record.lastVerifiedAt
                      ? ` · verified ${new Date(record.lastVerifiedAt).toLocaleDateString('en-GB')}`
                      : ''}
                    {record.expiresAt ? ` · expires ${record.expiresAt}` : ''}
                    {record.peopleCovered > 1 ? ` · covers ${record.peopleCovered} people` : ''}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[16px] font-extrabold tabular-nums">{formatBdt(record.amountBdt)}</p>
                  <p className="text-[11px] text-muted">{unitLabel(record.unit)}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(record)}
                    className="btn btn-light btn-sm inline-flex cursor-pointer items-center gap-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  {record.verificationStatus !== 'verified' ? (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () => setPriceVerification(record.id, 'verify', user?.id ?? ''),
                          'Price verified.',
                        )
                      }
                      className="btn btn-dark btn-sm inline-flex cursor-pointer items-center gap-1.5"
                    >
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Verify
                    </button>
                  ) : null}
                  {record.verificationStatus === 'verified' ? (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () => setPriceVerification(record.id, 'outdate', user?.id ?? ''),
                          'Marked outdated.',
                        )
                      }
                      className="btn btn-light btn-sm"
                    >
                      Mark outdated
                    </button>
                  ) : null}
                  {record.verificationStatus === 'pending' ? (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () => setPriceVerification(record.id, 'reject', user?.id ?? ''),
                          'Submission rejected.',
                        )
                      }
                      className="btn btn-light btn-sm text-clay"
                    >
                      Reject
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        () => setPriceActive(record.id, !record.isActive),
                        record.isActive ? 'Price deactivated.' : 'Price activated.',
                      )
                    }
                    className="btn btn-light btn-sm"
                  >
                    {record.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </article>
            ))}
            {prices.length === 0 ? (
              <div className="rounded-[1.25rem] border border-dashed border-line bg-surface p-8 text-center text-[13px] text-muted">
                No prices match these filters yet.
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}
