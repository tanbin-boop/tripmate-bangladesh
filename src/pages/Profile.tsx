import {
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import type { AuthResult, Profile as ProfileRecord, ProfileInput } from '../context/auth'
import { usePageMeta } from '../hooks/usePageMeta'
import { removeAvatar, uploadAvatar, validateAvatarFile } from '../lib/avatar'
import { roleLabel } from '../lib/roles'

type Notify = (message: string) => void

export function Profile() {
  usePageMeta({ title: 'Your profile', noindex: true })

  const { user, profile, roles, updateProfile, changePassword, signOut } = useAuth()
  const { notify } = useToast()

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Traveller'
  const initial = displayName.charAt(0).toUpperCase()
  const joinedAt = profile?.created_at ?? user?.created_at
  const memberSince = joinedAt
    ? new Date(joinedAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : '—'

  async function handleSignOut() {
    await signOut()
    notify('Signed out.')
  }

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <div className="max-w-2xl">
          <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25" aria-hidden="true" />
            Your account
          </span>
          <h1 className="mt-4 text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Profile &amp; <span className="serif-accent text-accent">security.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
            Manage how your account appears and keep your login secure.
          </p>
        </div>

        {!profile ? (
          <div className="mt-8 flex max-w-2xl items-start gap-2.5 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] leading-relaxed text-clay">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              We couldn’t load your profile. If this is a fresh project, run{' '}
              <code className="font-semibold">supabase/setup.sql</code> in the Supabase SQL Editor,
              then refresh this page.
            </span>
          </div>
        ) : null}

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.82fr_1.18fr]">
          <aside className="h-fit rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <div className="flex items-center gap-4">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt=""
                  className="h-16 w-16 rounded-lg object-cover ring-1 ring-line"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="grid h-16 w-16 place-items-center rounded-lg bg-forest text-xl font-extrabold text-lime">
                  {initial}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-[17px] font-extrabold tracking-[-0.03em]">
                  {displayName}
                </p>
                <p className="mt-0.5 truncate text-[12.5px] text-muted">{user?.email ?? '—'}</p>
              </div>
            </div>

            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-[12.5px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email
                </dt>
                <dd className="max-w-[60%] truncate font-semibold text-ink">{user?.email ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Role
                </dt>
                <dd className="font-semibold text-ink">
                  {roles.length ? roles.map(roleLabel).join(' · ') : 'Traveller'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted">
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Member since
                </dt>
                <dd className="font-semibold text-ink">{memberSince}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={handleSignOut}
              className="btn btn-light btn-sm mt-6 w-full text-clay"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </aside>

          <div className="grid gap-6">
            <ProfileDetailsForm
              key={profile?.id ?? 'pending'}
              profile={profile}
              onSave={updateProfile}
              notify={notify}
            />
            <PasswordForm onChangePassword={changePassword} notify={notify} />
          </div>
        </div>
      </div>
    </section>
  )
}

function ProfileDetailsForm({
  profile,
  onSave,
  notify,
}: {
  profile: ProfileRecord | null
  onSave: (input: ProfileInput) => Promise<AuthResult>
  notify: Notify
}) {
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '')
  const [saving, setSaving] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleAvatarFile(file: File | undefined) {
    if (!file || !profile) return
    setError('')
    setNotice('')

    const validationError = validateAvatarFile(file)
    if (validationError) {
      setError(validationError)
      return
    }

    const previousUrl = avatarUrl.trim()
    setAvatarBusy(true)
    try {
      const { url, error: uploadError } = await uploadAvatar(profile.id, file)
      if (uploadError || !url) {
        setError(uploadError ?? 'Could not upload this image. Try again.')
        return
      }

      const result = await onSave({ avatar_url: url })
      if (result.error) {
        setError(result.error)
        return
      }

      setAvatarUrl(url)
      void removeAvatar(profile.id, previousUrl)
      setNotice('Photo updated.')
      notify('Photo updated.')
    } finally {
      setAvatarBusy(false)
    }
  }

  async function handleRemoveAvatar() {
    if (!profile) return
    setError('')
    setNotice('')

    const previousUrl = avatarUrl.trim()
    setAvatarBusy(true)
    try {
      const result = await onSave({ avatar_url: '' })
      if (result.error) {
        setError(result.error)
        return
      }

      setAvatarUrl('')
      void removeAvatar(profile.id, previousUrl)
      setNotice('Photo removed.')
      notify('Photo removed.')
    } finally {
      setAvatarBusy(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (fullName.trim().length < 2) {
      setError('Enter your full name.')
      return
    }

    setSaving(true)
    try {
      const result = await onSave({
        full_name: fullName.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl.trim(),
      })

      if (result.error) {
        setError(result.error)
        return
      }

      setNotice('Profile saved.')
      notify('Profile saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8"
    >
      <h2 className="text-[18px] font-extrabold tracking-[-0.03em]">Personal details</h2>
      <p className="mt-1 text-[12.5px] text-muted">
        This information appears on your account only.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-name" className="field-label">
            Full name
          </label>
          <div className="field-shell flex items-center gap-2">
            <UserRound className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value)
                if (error) setError('')
              }}
              placeholder="Your full name"
              autoComplete="name"
              className="field-control"
            />
          </div>
        </div>
        <div>
          <label htmlFor="profile-phone" className="field-label">
            Phone (optional)
          </label>
          <div className="field-shell flex items-center gap-2">
            <Phone className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value)
                if (error) setError('')
              }}
              placeholder="+880 1XXX XXXXXX"
              autoComplete="tel"
              className="field-control"
            />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <span className="field-label">Profile photo</span>
        <div className="flex items-center gap-3">
          {avatarUrl.trim() ? (
            <img
              src={avatarUrl.trim()}
              alt=""
              className="h-12 w-12 rounded-lg object-cover ring-1 ring-line"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-forest text-base font-extrabold text-lime">
              {(fullName.trim().charAt(0) || '?').toUpperCase()}
            </span>
          )}
          <button
            type="button"
            disabled={avatarBusy}
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-70"
          >
            {avatarBusy ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Working…
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload photo
              </>
            )}
          </button>
          {avatarUrl.trim() ? (
            <button
              type="button"
              disabled={avatarBusy}
              onClick={handleRemoveAvatar}
              className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          ) : null}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            aria-label="Upload profile photo"
            onChange={(event) => {
              void handleAvatarFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </div>
        <p className="mt-1.5 text-[11.5px] text-muted">
          JPG, PNG, or WebP, up to 5 MB.
        </p>
      </div>

      <div className="mt-4">
        <label htmlFor="profile-avatar" className="field-label">
          Or paste an image link (optional)
        </label>
        <div className="field-shell flex items-center gap-2">
          <ImageIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            id="profile-avatar"
            type="url"
            value={avatarUrl}
            onChange={(event) => {
              setAvatarUrl(event.target.value)
              if (error) setError('')
            }}
            placeholder="https://example.com/photo.jpg"
            autoComplete="url"
            className="field-control"
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="profile-bio" className="field-label">
          Short bio (optional)
        </label>
        <textarea
          id="profile-bio"
          value={bio}
          onChange={(event) => {
            setBio(event.target.value)
            if (error) setError('')
          }}
          rows={3}
          placeholder="A line about how you like to travel."
          className="w-full resize-y rounded-2xl border border-line bg-surface px-3.5 py-3 text-[14px] font-medium text-ink outline-none transition hover:border-pine/35 focus:border-pine focus:ring-4 focus:ring-pine/8"
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      {notice ? (
        <p
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl bg-lime-soft px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-brand"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="btn btn-dark btn-sm mt-5 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {saving ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Saving…
          </>
        ) : (
          'Save changes'
        )}
      </button>
    </form>
  )
}

function PasswordForm({
  onChangePassword,
  notify,
}: {
  onChangePassword: (password: string) => Promise<AuthResult>
  notify: Notify
}) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (newPassword.length < 8) {
      setError('Use at least 8 characters for your new password.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSaving(true)
    try {
      const result = await onChangePassword(newPassword)
      if (result.error) {
        setError(result.error)
        return
      }

      setNewPassword('')
      setConfirmPassword('')
      setNotice('Password updated.')
      notify('Password updated.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-card sm:p-8"
    >
      <h2 className="text-[18px] font-extrabold tracking-[-0.03em]">Change password</h2>
      <p className="mt-1 text-[12.5px] text-muted">
        Use at least 8 characters. You’ll stay signed in on this device.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-password" className="field-label">
            New password
          </label>
          <div className="field-shell flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value)
                if (error) setError('')
              }}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className="field-control"
            />
          </div>
        </div>
        <div>
          <label htmlFor="confirm-password" className="field-label">
            Confirm new password
          </label>
          <div className="field-shell flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (error) setError('')
              }}
              placeholder="Repeat new password"
              autoComplete="new-password"
              className="field-control"
            />
          </div>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      {notice ? (
        <p
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl bg-lime-soft px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-brand"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="btn btn-dark btn-sm mt-5 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {saving ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Updating…
          </>
        ) : (
          'Update password'
        )}
      </button>
    </form>
  )
}
