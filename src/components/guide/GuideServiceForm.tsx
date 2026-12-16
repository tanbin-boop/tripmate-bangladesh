import { AlertCircle, ChevronDown, Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import {
  PRICING_TYPE_OPTIONS,
  parseItems,
  validateGuideService,
} from '../../lib/guideServices'
import type {
  GuideService,
  GuideServicePayload,
  GuideServicePricingType,
} from '../../lib/guideServices'

type GuideServiceFormProps = {
  initial?: GuideService | null
  saving: boolean
  error: string
  onCancel: () => void
  onSubmit: (payload: GuideServicePayload) => void | Promise<void>
}

export function GuideServiceForm({
  initial,
  saving,
  error,
  onCancel,
  onSubmit,
}: GuideServiceFormProps) {
  const id = useId()

  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [pricingType, setPricingType] = useState<GuideServicePricingType>(
    initial?.pricing_type ?? 'full_day',
  )
  const [price, setPrice] = useState(String(initial?.price_bdt ?? ''))
  const [duration, setDuration] = useState(
    initial?.duration_hours !== null && initial?.duration_hours !== undefined
      ? String(initial.duration_hours)
      : '',
  )
  const [minPeople, setMinPeople] = useState(String(initial?.min_people ?? 1))
  const [maxPeople, setMaxPeople] = useState(String(initial?.max_people ?? 1))
  const [included, setIncluded] = useState((initial?.included ?? []).join(', '))
  const [excluded, setExcluded] = useState((initial?.excluded ?? []).join(', '))
  const [isActive, setIsActive] = useState(initial?.is_active ?? true)
  const [localError, setLocalError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const priceBdt = Number(price)
    const durationHours = duration.trim() === '' ? null : Number(duration)
    const min = Number(minPeople)
    const max = Number(maxPeople)
    const validation = validateGuideService({
      title,
      priceBdt,
      durationHours,
      minPeople: min,
      maxPeople: max,
    })

    if (validation) {
      setLocalError(validation)
      return
    }

    setLocalError('')
    void onSubmit({
      title: title.trim(),
      description: description.trim(),
      pricingType,
      priceBdt,
      durationHours,
      minPeople: min,
      maxPeople: max,
      included: parseItems(included),
      excluded: parseItems(excluded),
      isActive,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[1.5rem] border border-pine/20 bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">
            {initial ? 'Edit service' : 'New service'}
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            Set one clear offer. You can add more services later.
          </p>
        </div>
        <button type="button" onClick={onCancel} className="btn btn-light btn-sm">
          Cancel
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-title`} className="field-label">
            Service title
          </label>
          <div className="field-shell">
            <input
              id={`${id}-title`}
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (localError) setLocalError('')
              }}
              placeholder="Sylhet tea garden day trip"
              className="field-control"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${id}-pricing`} className="field-label">
            Pricing type
          </label>
          <div className="field-shell flex items-center gap-2">
            <select
              id={`${id}-pricing`}
              value={pricingType}
              onChange={(event) => setPricingType(event.target.value as GuideServicePricingType)}
              className="field-control cursor-pointer"
            >
              {PRICING_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          </div>
        </div>

        <div>
          <label htmlFor={`${id}-price`} className="field-label">
            Price in BDT
          </label>
          <div className="field-shell">
            <input
              id={`${id}-price`}
              type="number"
              min={0}
              step={50}
              inputMode="numeric"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value)
                if (localError) setLocalError('')
              }}
              placeholder="4500"
              className="field-control"
            />
          </div>
          <p className="mt-1 text-[10.5px] text-muted">Travellers see this exact BDT amount.</p>
        </div>

        <div>
          <label htmlFor={`${id}-duration`} className="field-label">
            Duration in hours
          </label>
          <div className="field-shell">
            <input
              id={`${id}-duration`}
              type="number"
              min={0.5}
              step={0.5}
              inputMode="decimal"
              value={duration}
              onChange={(event) => {
                setDuration(event.target.value)
                if (localError) setLocalError('')
              }}
              placeholder="8"
              className="field-control"
            />
          </div>
          <p className="mt-1 text-[10.5px] text-muted">Optional for custom quotes.</p>
        </div>

        <div>
          <span className="field-label">Group size</span>
          <div className="grid grid-cols-2 gap-2">
            <div className="field-shell">
              <input
                type="number"
                min={1}
                inputMode="numeric"
                aria-label="Minimum people"
                value={minPeople}
                onChange={(event) => {
                  setMinPeople(event.target.value)
                  if (localError) setLocalError('')
                }}
                className="field-control"
              />
            </div>
            <div className="field-shell">
              <input
                type="number"
                min={1}
                inputMode="numeric"
                aria-label="Maximum people"
                value={maxPeople}
                onChange={(event) => {
                  setMaxPeople(event.target.value)
                  if (localError) setLocalError('')
                }}
                className="field-control"
              />
            </div>
          </div>
          <p className="mt-1 text-[10.5px] text-muted">Minimum and maximum travellers.</p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${id}-description`} className="field-label">
            Description
          </label>
          <div className="field-shell">
            <textarea
              id={`${id}-description`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What happens on this trip, where you go, and who it suits."
              rows={3}
              className="field-control resize-y"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${id}-included`} className="field-label">
            Included
          </label>
          <div className="field-shell">
            <textarea
              id={`${id}-included`}
              value={included}
              onChange={(event) => setIncluded(event.target.value)}
              placeholder="Transport, lunch, guide fee"
              rows={3}
              className="field-control resize-y"
            />
          </div>
          <p className="mt-1 text-[10.5px] text-muted">Separate with commas or new lines.</p>
        </div>

        <div>
          <label htmlFor={`${id}-excluded`} className="field-label">
            Not included
          </label>
          <div className="field-shell">
            <textarea
              id={`${id}-excluded`}
              value={excluded}
              onChange={(event) => setExcluded(event.target.value)}
              placeholder="Entry tickets, personal shopping"
              rows={3}
              className="field-control resize-y"
            />
          </div>
          <p className="mt-1 text-[10.5px] text-muted">Separate with commas or new lines.</p>
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-canvas/40 p-3.5">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-pine"
        />
        <span>
          <span className="block text-[12.5px] font-bold">Show this service publicly</span>
          <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted">
            It still stays hidden until your guide profile is approved.
          </span>
        </span>
      </label>

      {localError || error ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {localError || error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="btn btn-light btn-sm">
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="btn btn-dark btn-sm disabled:cursor-not-allowed disabled:opacity-70"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : initial ? (
            'Save service'
          ) : (
            'Add service'
          )}
        </button>
      </div>
    </form>
  )
}
