import { AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthPageShell } from '../components/auth/AuthPageShell'
import { useAuth } from '../context/auth'
import { usePageMeta } from '../hooks/usePageMeta'

export function ResetPassword() {
  usePageMeta({ title: 'Set a new password', noindex: true })

  const { user, loading, completePasswordReset } = useAuth()
  const id = useId()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError('')

    if (newPassword.length < 8) {
      setError('Use at least 8 characters for your new password.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const result = await completePasswordReset(newPassword)
      if (result.error) {
        setError(result.error)
        return
      }
      setDone(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageShell
      eyebrow="New password"
      title={
        <>
          Pick a <span className="serif-accent text-lime">new password.</span>
        </>
      }
      description="Choose something you’ll remember — at least 8 characters. You’ll be signed in on this device."
      benefits={[
        'Your old password will stop working',
        'We never store or see your password',
        'Change it any time from your profile',
      ]}
    >
      {done ? (
        <div className="grid gap-4">
          <p
            role="status"
            className="flex items-start gap-2 rounded-xl bg-lime-soft px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-brand"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Password updated. You can now log in with your new password.
          </p>
          <p className="text-center text-[12.5px] text-muted">
            <Link to="/login" className="font-bold text-accent hover:underline">
              Go to log in
            </Link>
          </p>
        </div>
      ) : loading ? (
        <p className="flex items-center gap-2 text-[14px] text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Checking your reset link…
        </p>
      ) : !user ? (
        <div className="grid gap-4">
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            This reset link is invalid or has expired. Request a new one to continue.
          </p>
          <p className="text-center text-[12.5px] text-muted">
            <Link
              to="/forgot-password"
              className="font-bold text-accent hover:underline"
            >
              Request a new reset link
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <div>
            <label htmlFor={`${id}-new`} className="field-label">
              New password
            </label>
            <div className="field-shell flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                id={`${id}-new`}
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
            <label htmlFor={`${id}-confirm`} className="field-label">
              Confirm new password
            </label>
            <div className="field-shell flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                id={`${id}-confirm`}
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

          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-lime w-full disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Updating…
              </>
            ) : (
              'Set new password'
            )}
          </button>
        </form>
      )}
    </AuthPageShell>
  )
}
