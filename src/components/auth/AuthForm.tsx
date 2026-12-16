import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { useAuthModal } from '../../context/auth-modal'
import type { AuthMode } from '../../context/auth-modal'
import { useLanguage } from '../../context/language'
import { useToast } from '../ui/toast'

type AuthFormProps = {
  mode: AuthMode
  onSuccess?: () => void
  compact?: boolean
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function AuthForm({ mode, onSuccess, compact = false }: AuthFormProps) {
  const { signIn, signUp, configured } = useAuth()
  const { openAuth } = useAuthModal()
  const { notify } = useToast()
  const { t } = useLanguage()
  const location = useLocation()
  const id = useId()

  const isLogin = mode === 'login'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validate() {
    if (!isLogin && fullName.trim().length < 2) {
      return 'Enter your full name.'
    }
    if (!emailPattern.test(email.trim())) {
      return 'Enter a valid email address.'
    }
    if (!password) {
      return 'Enter your password.'
    }
    if (!isLogin && password.length < 8) {
      return 'Use at least 8 characters for your password.'
    }
    if (!isLogin && password !== confirmPassword) {
      return 'Passwords do not match.'
    }
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setNotice('')
    setSubmitting(true)

    try {
      if (isLogin) {
        const result = await signIn(email.trim(), password)
        if (result.error) {
          setError(result.error)
          return
        }
        notify('Signed in. Welcome back.')
        onSuccess?.()
        return
      }

      const result = await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })

      if (result.error) {
        setError(result.error)
        return
      }

      if (result.needsConfirmation) {
        setNotice('Account created. Check your email to confirm your address, then log in.')
        return
      }

      notify('Account created. Welcome to TripMate.')
      onSuccess?.()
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
    <form onSubmit={handleSubmit} noValidate className={compact ? 'space-y-3.5' : 'space-y-4'}>
      {!isLogin ? (
        <div>
          <label htmlFor={`${id}-name`} className="field-label">
            {t('auth.fullName')}
          </label>
          <div className="field-shell flex items-center gap-2">
            <User className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              id={`${id}-name`}
              data-autofocus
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
      ) : null}

      <div>
        <label htmlFor={`${id}-email`} className="field-label">
          {t('auth.email')}
        </label>
        <div className="field-shell flex items-center gap-2">
          <Mail className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            id={`${id}-email`}
            data-autofocus={isLogin ? true : undefined}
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
          {t('auth.password')}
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
            placeholder={isLogin ? 'Your password' : 'At least 8 characters'}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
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
        {isLogin && !compact ? (
          <Link
            to="/forgot-password"
            className="mt-1 inline-block text-[12px] font-semibold text-accent hover:underline"
          >
            {t('auth.forgotPassword')}
          </Link>
        ) : null}
      </div>

      {!isLogin ? (
        <div>
          <label htmlFor={`${id}-confirm`} className="field-label">
            {t('auth.confirmPassword')}
          </label>
          <div className="field-shell flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              id={`${id}-confirm`}
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (error) setError('')
              }}
              placeholder="Repeat your password"
              autoComplete="new-password"
              className="field-control"
            />
          </div>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-clay"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      {notice ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl bg-lime-soft px-3.5 py-3 text-[12.5px] leading-relaxed font-medium text-brand"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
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
            {isLogin ? t('auth.login') : t('auth.createAccount')}
          </>
        ) : isLogin ? (
          t('auth.login')
        ) : (
          t('auth.createAccount')
        )}
      </button>

      <p className="text-center text-[12.5px] text-muted">
        {isLogin ? t('auth.newToTripMate') : t('auth.alreadyHaveAccount')}{' '}
        {compact ? (
          <button
            type="button"
            onClick={() => openAuth(isLogin ? 'signup' : 'login')}
            className="font-bold text-accent hover:underline"
          >
            {isLogin ? t('auth.createAccount') : t('auth.login')}
          </button>
        ) : (
          <Link
            to={isLogin ? '/register' : '/login'}
            state={location.state}
            className="font-bold text-accent hover:underline"
          >
            {isLogin ? t('auth.createAccount') : t('auth.login')}
          </Link>
        )}
      </p>
    </form>
  )
}
