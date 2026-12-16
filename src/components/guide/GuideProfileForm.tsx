import { AlertCircle, ChevronDown, ImagePlus, Loader2, MapPin } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { BD_DISTRICT_GROUPS, BD_DISTRICTS } from '../../data/bdDistricts'
import { useDestinations } from '../../hooks/useDestinations'
import { formatList, parseList, saveGuideProfile, uploadGuidePhoto } from '../../lib/guides'
import type { GuideProfile } from '../../lib/guides'
import { supabase } from '../../lib/supabase'
import { useToast } from '../ui/toast'

type GuideProfileFormProps = {
  userId: string
  profile: GuideProfile | null
  serviceAreas: string[]
  defaultFullName?: string
  onSaved: (guideId: string) => void | Promise<void>
  submitLabel?: string
}

const MAX_PHOTO_SIZE = 5 * 1024 * 1024

export function GuideProfileForm({
  userId,
  profile,
  serviceAreas,
  defaultFullName = '',
  onSaved,
  submitLabel,
}: GuideProfileFormProps) {
  const id = useId()
  const { data: destinations, loading: destinationsLoading } = useDestinations()
  const { notify } = useToast()

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [fullName, setFullName] = useState(profile?.full_name ?? defaultFullName)
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [baseLocation, setBaseLocation] = useState(profile?.base_location ?? '')
  const [languages, setLanguages] = useState(formatList(profile?.languages ?? ['Bangla']))
  const [specialties, setSpecialties] = useState(formatList(profile?.specialties ?? []))
  const [yearsExperience, setYearsExperience] = useState(
    String(profile?.years_experience ?? 0),
  )
  const [qualifications, setQualifications] = useState(profile?.qualifications ?? '')
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(profile?.profile_photo_url ?? '')
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(profile?.cover_photo_url ?? '')
  const [selectedAreas, setSelectedAreas] = useState<string[]>(serviceAreas)
  const [uploading, setUploading] = useState<'profile' | 'cover' | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const hasLegacyBaseLocation =
    baseLocation.trim().length > 0 && !BD_DISTRICTS.includes(baseLocation.trim())

  function toggleArea(slug: string) {
    setSelectedAreas((current) =>
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
    )
    if (error) setError('')
  }

  async function persistPhoto(kind: 'profile' | 'cover', url: string | null) {
    // Photos save immediately so a refresh never loses them. New guides without a
    // profile row yet are covered by the normal Save submit below.
    if (!profile?.id) return null

    const column = kind === 'profile' ? 'profile_photo_url' : 'cover_photo_url'
    const { data, error: saveError } = await supabase
      .from('guide_profiles')
      .update({ [column]: url })
      .eq('id', profile.id)
      .select('id')

    if (saveError || !data || data.length === 0) {
      return 'Photo changed, but not saved yet — press Save profile.'
    }
    return null
  }

  async function handlePhoto(file: File | undefined, kind: 'profile' | 'cover') {
    if (!file) return

    if (file.size > MAX_PHOTO_SIZE) {
      setError('Images must be 5 MB or smaller.')
      return
    }

    setError('')
    setUploading(kind)

    const result = await uploadGuidePhoto(userId, file, kind)

    if (result.error || !result.url) {
      setError(result.error ?? 'Could not upload this image.')
      setUploading(null)
      return
    }

    if (kind === 'profile') setProfilePhotoUrl(result.url)
    else setCoverPhotoUrl(result.url)

    const saveWarning = await persistPhoto(kind, result.url)
    if (saveWarning) {
      setError(saveWarning)
      notify(saveWarning)
    } else {
      notify(kind === 'profile' ? 'Profile photo saved.' : 'Cover photo saved.')
    }
    setUploading(null)
  }

  async function handleRemovePhoto(kind: 'profile' | 'cover') {
    if (kind === 'profile') setProfilePhotoUrl('')
    else setCoverPhotoUrl('')

    const saveWarning = await persistPhoto(kind, null)
    if (saveWarning) setError(saveWarning)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    if (displayName.trim().length < 2) {
      setError('Enter the name travellers will see.')
      return
    }
    if (fullName.trim().length < 2) {
      setError('Enter your full legal name.')
      return
    }
    if (baseLocation.trim().length < 2) {
      setError('Enter your base city or district.')
      return
    }

    const parsedLanguages = parseList(languages)
    if (parsedLanguages.length === 0) {
      setError('Add at least one language you guide in.')
      return
    }
    if (selectedAreas.length === 0) {
      setError('Choose at least one destination you guide in.')
      return
    }

    setError('')
    setSaving(true)

    try {
      const result = await saveGuideProfile({
        displayName: displayName.trim(),
        fullName: fullName.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        baseLocation: baseLocation.trim(),
        languages: parsedLanguages,
        specialties: parseList(specialties),
        yearsExperience: Math.min(60, Math.max(0, Number(yearsExperience) || 0)),
        qualifications: qualifications.trim(),
        profilePhotoUrl,
        coverPhotoUrl,
        serviceAreas: selectedAreas,
      })

      if (result.error || !result.guideId) {
        setError(result.error ?? 'Could not save your guide profile.')
        return
      }

      notify(profile ? 'Guide profile saved.' : 'Guide profile created.')
      await onSaved(result.guideId)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
        <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Public profile</h2>
        <p className="mt-1 text-[12px] text-muted">
          This is what travellers will see once your application is approved.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-display`} className="field-label">
              Display name
            </label>
            <div className="field-shell">
              <input
                id={`${id}-display`}
                type="text"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value)
                  if (error) setError('')
                }}
                placeholder="Rafi Ahmed"
                autoComplete="nickname"
                className="field-control"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-full`} className="field-label">
              Full legal name
            </label>
            <div className="field-shell">
              <input
                id={`${id}-full`}
                type="text"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value)
                  if (error) setError('')
                }}
                placeholder="Rafi Ahmed"
                autoComplete="name"
                className="field-control"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-phone`} className="field-label">
              Phone
            </label>
            <div className="field-shell">
              <input
                id={`${id}-phone`}
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+880 1XXXXXXXXX"
                autoComplete="tel"
                className="field-control"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-base`} className="field-label">
              Base city or district
            </label>
            <div className="field-shell flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <select
                id={`${id}-base`}
                value={baseLocation}
                onChange={(event) => {
                  setBaseLocation(event.target.value)
                  if (error) setError('')
                }}
                className="field-control cursor-pointer"
              >
                <option value="">Select a district</option>
                {hasLegacyBaseLocation ? (
                  <option value={baseLocation}>{baseLocation} (current)</option>
                ) : null}
                {BD_DISTRICT_GROUPS.map((group) => (
                  <optgroup key={group.division} label={`${group.division} Division`}>
                    {group.districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            </div>
            <p className="mt-1 text-[10.5px] text-muted">
              Choose the district you usually start trips from.
            </p>
          </div>

          <div>
            <label htmlFor={`${id}-years`} className="field-label">
              Years of experience
            </label>
            <div className="field-shell">
              <input
                id={`${id}-years`}
                type="number"
                min={0}
                max={60}
                value={yearsExperience}
                onChange={(event) => setYearsExperience(event.target.value)}
                className="field-control"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-languages`} className="field-label">
              Languages
            </label>
            <div className="field-shell">
              <input
                id={`${id}-languages`}
                type="text"
                value={languages}
                onChange={(event) => {
                  setLanguages(event.target.value)
                  if (error) setError('')
                }}
                placeholder="Bangla, English"
                className="field-control"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4">
          <div>
            <label htmlFor={`${id}-bio`} className="field-label">
              Short bio
            </label>
            <div className="field-shell">
              <textarea
                id={`${id}-bio`}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Tell travellers about your local knowledge, guiding style, and favourite places."
                rows={4}
                className="field-control resize-y"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-specialties`} className="field-label">
              Specialties
            </label>
            <div className="field-shell">
              <input
                id={`${id}-specialties`}
                type="text"
                value={specialties}
                onChange={(event) => setSpecialties(event.target.value)}
                placeholder="Tea gardens, hiking, photography"
                className="field-control"
              />
            </div>
            <p className="mt-1 text-[10.5px] text-muted">Separate with commas.</p>
          </div>

          <div>
            <label htmlFor={`${id}-qualifications`} className="field-label">
              Qualifications or certifications
            </label>
            <div className="field-shell">
              <textarea
                id={`${id}-qualifications`}
                value={qualifications}
                onChange={(event) => setQualifications(event.target.value)}
                placeholder="Tourism training, first-aid certificate, language certificates."
                rows={3}
                className="field-control resize-y"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
        <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Photos</h2>
        <p className="mt-1 text-[12px] text-muted">
          Use a clear face photo and a landscape cover photo. JPG, PNG, or WebP up to 5 MB.
          Photos save automatically when uploaded — other changes still need Save profile.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <PhotoField
            id={`${id}-profile-photo`}
            label="Profile photo"
            url={profilePhotoUrl}
            uploading={uploading === 'profile'}
            onChange={(file) => handlePhoto(file, 'profile')}
            onRemove={() => void handleRemovePhoto('profile')}
            aspect="portrait"
          />
          <PhotoField
            id={`${id}-cover-photo`}
            label="Cover photo"
            url={coverPhotoUrl}
            uploading={uploading === 'cover'}
            onChange={(file) => handlePhoto(file, 'cover')}
            onRemove={() => void handleRemovePhoto('cover')}
            aspect="wide"
          />
        </div>
      </section>

      <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
        <h2 className="text-[16px] font-extrabold tracking-[-0.03em]">Where do you guide?</h2>
        <p className="mt-1 text-[12px] text-muted">
          Choose the destinations you can guide in. At least one is required.
        </p>

        {destinationsLoading ? (
          <p className="mt-4 text-[12px] text-muted">Loading destinations…</p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {destinations.map((destination) => {
              const checked = selectedAreas.includes(destination.id)
              return (
                <label
                  key={destination.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition ${
                    checked
                      ? 'border-pine/35 bg-lime-soft/45'
                      : 'border-line bg-canvas/40 hover:border-pine/20'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleArea(destination.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-pine"
                  />
                  <span>
                    <span className="block text-[12.5px] font-bold">{destination.name}</span>
                    <span className="mt-0.5 block text-[10.5px] text-muted">
                      {destination.location}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        )}
      </section>

      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] leading-relaxed text-muted">
          Saving does not publish you. A TripMate admin must approve your profile first.
        </p>
        <button
          type="submit"
          disabled={saving || uploading !== null}
          className="btn btn-dark w-full disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : (
            (submitLabel ?? (profile ? 'Save profile' : 'Create guide profile'))
          )}
        </button>
      </div>
    </form>
  )
}

function PhotoField({
  id,
  label,
  url,
  uploading,
  onChange,
  onRemove,
  aspect,
}: {
  id: string
  label: string
  url: string
  uploading: boolean
  onChange: (file: File | undefined) => void
  onRemove: () => void
  aspect: 'portrait' | 'wide'
}) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <div
        className={`relative overflow-hidden rounded-lg border border-line bg-canvas ${
          aspect === 'portrait' ? 'aspect-[4/3]' : 'aspect-[16/9]'
        }`}
      >
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-muted">
            <ImagePlus className="h-7 w-7" aria-hidden="true" />
          </span>
        )}
        {uploading ? (
          <span className="absolute inset-0 grid place-items-center bg-forest/55 text-cream">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <label
          htmlFor={id}
          className="btn btn-light btn-sm cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {url ? 'Replace' : 'Upload'}
        </label>
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={uploading}
          onChange={(event) => {
            onChange(event.target.files?.[0])
            event.currentTarget.value = ''
          }}
        />
        {url ? (
          <button type="button" onClick={onRemove} className="btn btn-light btn-sm text-clay">
            Remove
          </button>
        ) : null}
      </div>
    </div>
  )
}
