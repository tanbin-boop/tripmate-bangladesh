import {
  AlertCircle,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../context/auth'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  createDestination,
  deleteDestination,
  fetchAdminDestinations,
  fetchAdminReviews,
  parseHighlights,
  setReviewStatus,
  slugify,
  updateDestination,
  uploadDestinationImage,
  validateDestinationInput,
} from '../../lib/content'
import type { AdminDestination, AdminReview, DestinationInput } from '../../lib/content'

type FormState = {
  name: string
  slug: string
  category: string
  description: string
  location: string
  image_url: string
  image_alt: string
  best_time: string
  starting_from: string
  per_person_per_night: string
  transport_from_dhaka: string
  highlights: string
  featured: boolean
}

const emptyForm: FormState = {
  name: '',
  slug: '',
  category: '',
  description: '',
  location: '',
  image_url: '',
  image_alt: '',
  best_time: '',
  starting_from: '',
  per_person_per_night: '',
  transport_from_dhaka: '',
  highlights: '',
  featured: false,
}

function toForm(destination: AdminDestination): FormState {
  return {
    name: destination.name,
    slug: destination.slug,
    category: destination.category,
    description: destination.description ?? '',
    location: destination.location ?? '',
    image_url: destination.image_url ?? '',
    image_alt: destination.image_alt ?? '',
    best_time: destination.best_time ?? '',
    starting_from: destination.starting_from != null ? String(destination.starting_from) : '',
    per_person_per_night:
      destination.per_person_per_night != null ? String(destination.per_person_per_night) : '',
    transport_from_dhaka:
      destination.transport_from_dhaka != null ? String(destination.transport_from_dhaka) : '',
    highlights: destination.highlights.join(', '),
    featured: destination.featured,
  }
}

function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed)
  return Number.isNaN(parsed) ? null : parsed
}

function reviewTone(status: AdminReview['status']) {
  if (status === 'published') return 'bg-lime-soft text-brand'
  if (status === 'hidden') return 'bg-warning-soft text-warning'
  return 'bg-clay/10 text-clay'
}

export function AdminContentPage() {
  usePageMeta({ title: 'Content management', noindex: true })

  const { notify } = useToast()
  const { user } = useAuth()
  const [destinations, setDestinations] = useState<AdminDestination[]>([])
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [slugTouched, setSlugTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null)
  const [confirmingRemoveId, setConfirmingRemoveId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [imageBusy, setImageBusy] = useState(false)
  const [imageError, setImageError] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([fetchAdminDestinations(), fetchAdminReviews()]).then(
      ([destinationsResult, reviewsResult]) => {
        if (!active) return
        setDestinations(destinationsResult.data ?? [])
        setReviews(reviewsResult.data ?? [])
        setError(destinationsResult.error ?? reviewsResult.error ?? '')
        setLoading(false)
      },
    )

    return () => {
      active = false
    }
  }, [reloadKey])

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setSlugTouched(false)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(destination: AdminDestination) {
    setEditingId(destination.id)
    setForm(toForm(destination))
    setSlugTouched(true)
    setFormError('')
    setFormOpen(true)
  }

  function updateField(field: keyof FormState, value: string | boolean) {
    setForm((current) => {
      const next = { ...current, [field]: value }
      if (field === 'name' && !slugTouched) {
        next.slug = slugify(String(value))
      }
      if (field === 'slug') {
        setSlugTouched(true)
      }
      return next
    })
  }

  async function handleImageFile(file: File | undefined) {
    if (!file || !user) return
    setImageError('')
    setImageBusy(true)
    try {
      const result = await uploadDestinationImage(user.id, file)
      if (result.error || !result.url) {
        setImageError(result.error ?? 'Could not upload this image.')
        return
      }
      updateField('image_url', result.url)
    } finally {
      setImageBusy(false)
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setFormError('')

    const input: DestinationInput = {
      slug: form.slug,
      name: form.name,
      category: form.category,
      description: form.description,
      location: form.location,
      image_url: form.image_url,
      image_alt: form.image_alt,
      best_time: form.best_time,
      starting_from: toNumberOrNull(form.starting_from),
      per_person_per_night: toNumberOrNull(form.per_person_per_night),
      transport_from_dhaka: toNumberOrNull(form.transport_from_dhaka),
      highlights: parseHighlights(form.highlights),
      featured: form.featured,
    }

    const validationError = validateDestinationInput(input)
    if (validationError) {
      setFormError(validationError)
      return
    }

    setSaving(true)
    try {
      const result = editingId
        ? await updateDestination(editingId, input)
        : await createDestination(input)
      if (result.error) {
        setFormError(result.error)
        return
      }
      setFormOpen(false)
      notify(editingId ? 'Destination updated.' : 'Destination added.')
      refresh()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(destination: AdminDestination) {
    setBusyId(destination.id)
    setError('')
    try {
      const result = await deleteDestination(destination.id)
      if (result.error) {
        setError(result.error)
        return
      }
      setDestinations((current) => current.filter((entry) => entry.id !== destination.id))
      setConfirmingDeleteId(null)
      notify('Destination deleted.')
    } finally {
      setBusyId(null)
    }
  }

  async function changeReviewStatus(review: AdminReview, status: AdminReview['status']) {
    setBusyId(review.id)
    setError('')
    try {
      const result = await setReviewStatus(review.id, status)
      if (result.error) {
        setError(result.error)
        return
      }
      setReviews((current) =>
        current.map((entry) => (entry.id === review.id ? { ...entry, status } : entry)),
      )
      setConfirmingRemoveId(null)
      notify(
        status === 'published'
          ? 'Review is visible again.'
          : status === 'hidden'
            ? 'Review hidden.'
            : 'Review removed.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const numberFields: Array<{ key: 'starting_from' | 'per_person_per_night' | 'transport_from_dhaka'; label: string }> = [
    { key: 'starting_from', label: 'Starting from (৳)' },
    { key: 'per_person_per_night', label: 'Per person / night (৳)' },
    { key: 'transport_from_dhaka', label: 'Transport from Dhaka (৳)' },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Admin · content</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Content <span className="serif-accent text-accent">management.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Edit destinations and moderate reviews. Changes appear on the public site right away.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={refresh} className="btn btn-light btn-sm w-fit">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
          <button type="button" onClick={openCreate} className="btn btn-dark btn-sm w-fit">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add destination
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={refresh} className="font-bold underline underline-offset-2">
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
                  {editingId ? 'Edit destination' : 'Add destination'}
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
                  <label htmlFor="dest-name" className="field-label">Name</label>
                  <input id="dest-name" type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Sajek Valley" className="field-control" />
                </div>
                <div>
                  <label htmlFor="dest-slug" className="field-label">URL slug</label>
                  <input id="dest-slug" type="text" value={form.slug} onChange={(e) => updateField('slug', e.target.value)} placeholder="sajek-valley" className="field-control" />
                </div>
                <div>
                  <label htmlFor="dest-category" className="field-label">Category</label>
                  <input id="dest-category" type="text" value={form.category} onChange={(e) => updateField('category', e.target.value)} placeholder="Mountains" className="field-control" />
                </div>
                <div>
                  <label htmlFor="dest-location" className="field-label">Location</label>
                  <input id="dest-location" type="text" value={form.location} onChange={(e) => updateField('location', e.target.value)} placeholder="Bandarban" className="field-control" />
                </div>
                <div className="sm:col-span-2">
                  <span className="field-label">Destination image</span>
                  <div className="flex items-center gap-3">
                    {form.image_url ? (
                      <img
                        src={form.image_url}
                        alt=""
                        className="h-14 w-20 shrink-0 rounded-lg object-cover ring-1 ring-line"
                      />
                    ) : null}
                    <label
                      htmlFor="dest-image-file"
                      className="btn btn-light btn-sm inline-flex cursor-pointer items-center gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {imageBusy ? 'Uploading…' : 'Upload image'}
                    </label>
                    <input
                      id="dest-image-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={imageBusy}
                      onChange={(event) => {
                        void handleImageFile(event.target.files?.[0])
                        event.target.value = ''
                      }}
                    />
                  </div>
                  <input
                    id="dest-image"
                    type="url"
                    value={form.image_url}
                    onChange={(e) => updateField('image_url', e.target.value)}
                    placeholder="…or paste an image URL"
                    aria-label="Destination image URL"
                    className="field-control mt-2"
                  />
                  <p className="mt-1.5 text-[11px] text-muted">JPG, PNG, or WebP, up to 5 MB.</p>
                  {imageError ? (
                    <p role="alert" className="mt-2 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {imageError}
                    </p>
                  ) : null}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="dest-image-alt" className="field-label">Image description (alt text)</label>
                  <input id="dest-image-alt" type="text" value={form.image_alt} onChange={(e) => updateField('image_alt', e.target.value)} className="field-control" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="dest-description" className="field-label">Description</label>
                  <textarea id="dest-description" value={form.description} onChange={(e) => updateField('description', e.target.value)} rows={4} className="w-full resize-y rounded-2xl border border-line bg-surface px-3.5 py-3 text-[14px] font-medium text-ink outline-none transition hover:border-pine/35 focus:border-pine focus:ring-4 focus:ring-pine/8" />
                </div>
                <div>
                  <label htmlFor="dest-best-time" className="field-label">Best time to visit</label>
                  <input id="dest-best-time" type="text" value={form.best_time} onChange={(e) => updateField('best_time', e.target.value)} placeholder="Nov – Feb" className="field-control" />
                </div>
                <div>
                  <label htmlFor="dest-highlights" className="field-label">Highlights (comma-separated)</label>
                  <input id="dest-highlights" type="text" value={form.highlights} onChange={(e) => updateField('highlights', e.target.value)} placeholder="Cloud sea, viewpoints, tribal villages" className="field-control" />
                </div>
                {numberFields.map((field) => (
                  <div key={field.key}>
                    <label htmlFor={`dest-${field.key}`} className="field-label">{field.label}</label>
                    <input id={`dest-${field.key}`} type="number" min="0" value={form[field.key]} onChange={(e) => updateField(field.key, e.target.value)} className="field-control" />
                  </div>
                ))}
                <label className="flex items-center gap-2.5 text-[13px] font-semibold text-ink sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => updateField('featured', e.target.checked)}
                    className="h-4 w-4 accent-[#123B32]"
                  />
                  Featured on the homepage
                </label>
              </div>

              {formError ? (
                <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {formError}
                </p>
              ) : null}

              <div className="mt-5 flex flex-wrap gap-2">
                <button type="submit" disabled={saving} className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add destination'}
                </button>
                <button type="button" disabled={saving} onClick={() => setFormOpen(false)} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70">
                  Cancel
                </button>
              </div>
            </form>
          ) : null}

          <h2 className="mt-8 text-[16px] font-extrabold tracking-[-0.03em]">Destinations</h2>
          {destinations.length === 0 ? (
            <div className="mt-3 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center">
              <p className="text-[15px] font-extrabold tracking-[-0.03em]">No destinations yet.</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">Add your first destination above.</p>
            </div>
          ) : (
            <ul className="mt-3 grid gap-3">
              {destinations.map((destination) => {
                const busy = busyId === destination.id
                const confirmingDelete = confirmingDeleteId === destination.id
                return (
                  <li key={destination.id} className="flex flex-col gap-3 rounded-[1.25rem] border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:gap-4">
                    {destination.image_url ? (
                      <img src={destination.image_url} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-lime-soft text-[16px] font-extrabold text-brand">
                        {destination.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[14px] font-extrabold tracking-[-0.025em]">{destination.name}</p>
                        {destination.featured ? (
                          <span className="inline-flex rounded-full bg-lime-soft px-2.5 py-1 text-2xs font-bold tracking-[0.1em] text-brand uppercase">
                            Featured
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        /{destination.slug} · {destination.category}
                        {destination.starting_from != null ? ` · from ৳${Number(destination.starting_from).toLocaleString('en-US')}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button type="button" disabled={busy} onClick={() => openEdit(destination)} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60">
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      {confirmingDelete ? (
                        <>
                          <button type="button" disabled={busy} onClick={() => void handleDelete(destination)} className="btn btn-sm bg-clay text-white disabled:cursor-not-allowed disabled:opacity-60">
                            Confirm delete
                          </button>
                          <button type="button" disabled={busy} onClick={() => setConfirmingDeleteId(null)} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button type="button" disabled={busy} onClick={() => setConfirmingDeleteId(destination.id)} className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60">
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <h2 className="mt-10 text-[16px] font-extrabold tracking-[-0.03em]">Reviews moderation</h2>
          {reviews.length === 0 ? (
            <div className="mt-3 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center">
              <p className="text-[15px] font-extrabold tracking-[-0.03em]">No reviews yet.</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">Published guide reviews will appear here.</p>
            </div>
          ) : (
            <ul className="mt-3 grid gap-3">
              {reviews.map((review) => {
                const busy = busyId === review.id
                const confirmingRemove = confirmingRemoveId === review.id
                return (
                  <li key={review.id} className="rounded-[1.25rem] border border-line bg-surface p-4 shadow-card sm:p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[12px] font-bold text-ink">
                        <Star className="h-3.5 w-3.5 fill-warning text-warning" aria-hidden="true" />
                        {review.rating}/5
                      </span>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.1em] uppercase ${reviewTone(review.status)}`}>
                        {review.status}
                      </span>
                      <span className="text-[11px] text-muted">{review.guideName}</span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink/85">{review.comment || 'No comment.'}</p>
                    <p className="mt-1 text-[11px] text-muted">By {review.reviewer_name || 'Unknown traveller'}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {review.status !== 'published' ? (
                        <button type="button" disabled={busy} onClick={() => void changeReviewStatus(review, 'published')} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Restore (publish)
                        </button>
                      ) : null}
                      {review.status === 'published' ? (
                        <button type="button" disabled={busy} onClick={() => void changeReviewStatus(review, 'hidden')} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60">
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Hide
                        </button>
                      ) : null}
                      {review.status !== 'removed' ? (
                        confirmingRemove ? (
                          <>
                            <button type="button" disabled={busy} onClick={() => void changeReviewStatus(review, 'removed')} className="btn btn-sm bg-clay text-white disabled:cursor-not-allowed disabled:opacity-60">
                              Confirm remove
                            </button>
                            <button type="button" disabled={busy} onClick={() => setConfirmingRemoveId(null)} className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60">
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button type="button" disabled={busy} onClick={() => setConfirmingRemoveId(review.id)} className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60">
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        )
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
