import { Navigate, useNavigate } from 'react-router-dom'
import { AuthForm } from '../components/auth/AuthForm'
import { AuthPageShell } from '../components/auth/AuthPageShell'
import { useAuth } from '../context/auth'
import { usePageMeta } from '../hooks/usePageMeta'

export function Register() {
  usePageMeta({ title: 'Create an account', noindex: true })

  const { user, loading } = useAuth()
  const navigate = useNavigate()

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <AuthPageShell
      eyebrow="Create account"
      title={
        <>
          Start planning <span className="serif-accent text-lime">properly.</span>
        </>
      }
      description="One account for your trips, budgets, and itineraries across Bangladesh."
      benefits={[
        'Save and revisit trip plans',
        'Build budgets that match your group',
        'Keep your itinerary in one place',
      ]}
    >
      <AuthForm mode="signup" onSuccess={() => navigate('/dashboard', { replace: true })} />
    </AuthPageShell>
  )
}
