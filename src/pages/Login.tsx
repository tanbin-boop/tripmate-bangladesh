import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthForm } from '../components/auth/AuthForm'
import { AuthPageShell } from '../components/auth/AuthPageShell'
import { useAuth } from '../context/auth'
import { usePageMeta } from '../hooks/usePageMeta'

type LoginState = { from?: { pathname?: string; search?: string } } | null

export function Login() {
  usePageMeta({ title: 'Log in', noindex: true })

  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LoginState
  const redirectTo = state?.from
    ? `${state.from.pathname ?? '/dashboard'}${state.from.search ?? ''}`
    : '/dashboard'

  if (!loading && user) {
    return <Navigate to={redirectTo} replace />
  }

  return (
    <AuthPageShell
      eyebrow="Log in"
      title={
        <>
          Pick up where you <span className="serif-accent text-lime">left off.</span>
        </>
      }
      description="Your saved trips, budgets, and itineraries are waiting. Sign in to continue planning."
      benefits={[
        'Open saved trips and itineraries',
        'Keep budgets and traveller details in one place',
        'Your account is private and protected',
      ]}
    >
      <AuthForm mode="login" onSuccess={() => navigate(redirectTo, { replace: true })} />
    </AuthPageShell>
  )
}
