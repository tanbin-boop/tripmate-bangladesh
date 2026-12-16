import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthPageShell } from '../components/auth/AuthPageShell'
import { useAuth } from '../context/auth'
import { usePageMeta } from '../hooks/usePageMeta'

export function ForgotPassword() {
  usePageMeta({ title: 'Reset your password', noindex: true })

  const { requestPasswordReset } = useAuth()
  const id = useId()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError('')

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }

    setSubmitting(true)
    try {
      const result = await requestPasswordReset(email.trim())
      if (result.error) {
        // Rate-limit etc. are surfaced; an unknown address never errors here (Supabase
        // returns success either way), so the generic message below reveals nothing.
        setError(result.error)
        return
      }
      setSent(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageShell
      eyebrow="Reset password"
      title={
        <>
          Forgot it? <span className="serif-accent text-lime">We’ll fix it.</span>
        </>
      }
      description="Enter the email you signed up with and we’ll send you a link to set a new password."
      benefits={[
        'A secure link, valid for a short time',
        'Your old password stops working once you reset',
        'Stay in control — we never see your password',
      ]}
    >
      {sent ? (
        <div className="grid gap-4">
          <p
            role="status"
            className="flex items-start gap-2 rounded-xl bg-lime-soft px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-brand"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            If an account exists for that email, we’ve sent a reset link. Check your inbox.
          </p>
          <p className="text-center text-[12.5px] text-muted">
            <Link to="/login" className="font-bold text-accent hover:underline">
              Back to log in
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <div>
            <label htmlFor={`${id}-email`} className="field-label">
              Email address
            </label>
            <div className="field-shell flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                id={`${id}-email`}
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (error) setError('')
                }}
                placeholder="you@example.com"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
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
                Sending…
              </>
            ) : (
              'Send reset link'
            )}
          </button>

          <p className="text-center text-[12.5px] text-muted">
            Remembered it?{' '}
            <Link to="/login" className="font-bold text-accent hover:underline">
              Log in
            </Link>
          </p>
        </form>
      )}
    </AuthPageShell>
  )
}
