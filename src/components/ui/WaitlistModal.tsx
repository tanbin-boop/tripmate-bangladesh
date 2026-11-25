import { ArrowRight, CheckCircle2, Mail } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Modal } from './Modal'

type AuthMode = 'login' | 'signup'

type WaitlistModalProps = {
  mode: AuthMode | null
  onClose: () => void
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function WaitlistModal({ mode, onClose }: WaitlistModalProps) {
  const isLogin = mode === 'login'

  return (
    <Modal
      open={mode !== null}
      onClose={onClose}
      title={isLogin ? 'Sign-in is on the way.' : 'Accounts are coming soon.'}
      description={
        isLogin
          ? 'TripMate accounts are not part of this homepage preview yet. Join the preview list and we’ll let you know when sign-in opens.'
          : 'Save plans, compare trips, and come back to your itineraries later. Join the preview list to hear when accounts go live.'
      }
    >
      <WaitlistForm key={mode ?? 'closed'} onClose={onClose} />
    </Modal>
  )
}

function WaitlistForm({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = email.trim()

    if (!trimmed) {
      setError('Enter your email address to join the preview list.')
      return
    }

    if (!emailPattern.test(trimmed)) {
      setError('That email doesn’t look quite right. Try again.')
      return
    }

    setError('')
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div>
        <div className="flex items-start gap-3 rounded-2xl bg-lime-soft p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold text-forest">You’re on the preview list.</p>
            <p className="mt-1 text-[13px] leading-relaxed text-forest/70">
              This is a frontend preview, so no email was sent and no account was created.
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="btn btn-dark mt-5 w-full">
          Keep exploring
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="waitlist-email" className="field-label">
        Email address
      </label>
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3.5 py-3 transition focus-within:border-pine focus-within:ring-4 focus-within:ring-pine/8">
        <Mail className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <input
          id="waitlist-email"
          data-autofocus
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (error) setError('')
          }}
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'waitlist-error' : undefined}
          className="w-full min-w-0 border-0 bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-muted/60"
        />
      </div>
      {error ? (
        <p id="waitlist-error" className="mt-2 text-xs font-medium text-clay" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn btn-lime mt-4 w-full">
        Join the preview list
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
      <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
        No spam. No account is created in this preview. You can close this anytime.
      </p>
    </form>
  )
}
