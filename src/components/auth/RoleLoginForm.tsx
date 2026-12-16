import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import type { AppRole } from '../../lib/roles'
import { useToast } from '../ui/toast'

type RoleLoginFormProps = {
  role: AppRole
  onSuccess: () => void
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function RoleLoginForm({ role, onSuccess }: RoleLoginFormProps) {
  const { signInWithRole, configured } = useAuth()
  const { notify } = useToast()
  const id = useId()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    if (!emailPattern.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const result = await signInWithRole(email.trim(), password, role)
      if (result.error) {
        setError(result.error)
        return
      }
      notify(role === 'admin' ? 'Administrator access granted.' : 'Guide access granted.')
      onSuccess()
    } finally {
      setSubmitting(false)
    }
  }

  if (!configured) {
    return (
      <div
        role="alert"
        className="rounded-2xl bg-clay/10 px-4 py-3.5 text-[13px] leading-relaxed text-clay"
      >
        Authentication is not configured. Add your Supabase URL and publishable key to{' '}
        <code className="font-semibold">.env.local</code>, then restart the dev server.
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor={`${id}-email`} className="field-label">
          Email address
        </label>
        <div className="field-shell flex items-center gap-2">
          <Mail className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            id={`${id}-email`}
            data-autofocus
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

      <div>
        <label htmlFor={`${id}-password`} className="field-label">
          Password
        </label>
        <div className="field-shell flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            id={`${id}-password`}
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (error) setError('')
            }}
            placeholder="Your password"
            autoComplete="current-password"
            className="field-control"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="rounded-full p-1 text-muted transition hover:text-ink"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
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
            Checking access…
          </>
        ) : role === 'admin' ? (
          'Open admin portal'
        ) : (
          'Open guide portal'
        )}
      </button>

      <p className="text-center text-[12.5px] text-muted">
        Traveller instead?{' '}
        <Link to="/login" className="font-bold text-accent hover:underline">
          Use the traveller login
        </Link>
      </p>
    </form>
  )
}
