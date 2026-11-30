import { ArrowRight, LogOut, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { usePageMeta } from '../../hooks/usePageMeta'
import type { AppRole } from '../../lib/roles'
import { hasPortalAccess } from '../../lib/roles'
import { PortalLoading } from '../RequireRole'
import { useToast } from '../ui/toast'
import { AuthPageShell } from './AuthPageShell'
import { RoleLoginForm } from './RoleLoginForm'

type RoleLoginPageProps = {
  role: AppRole
  metaTitle: string
  eyebrow: string
  title: ReactNode
  description: string
  benefits: string[]
  defaultPath: string
  footnote: string
}

type LoginState = { from?: { pathname?: string }; denied?: boolean } | null

export function RoleLoginPage({
  role,
  metaTitle,
  eyebrow,
  title,
  description,
  benefits,
  defaultPath,
  footnote,
}: RoleLoginPageProps) {
  usePageMeta({ title: metaTitle, noindex: true })

  const { user, roles, loading, rolesLoading, signOut } = useAuth()
  const { notify } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as LoginState
  const redirectTo = state?.from?.pathname ?? defaultPath

  if (loading || rolesLoading) {
    return <PortalLoading label="Checking your account" />
  }

  if (user && hasPortalAccess(roles, role)) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSignOut() {
    await signOut()
    notify('Signed out.')
  }

  return (
    <AuthPageShell
      eyebrow={eyebrow}
      title={title}
      description={description}
      benefits={benefits}
      footnote={footnote}
    >
      {user ? (
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-clay/10 px-3 py-1.5 text-[9.5px] font-bold tracking-[0.14em] text-clay uppercase">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Access not granted
          </span>
          <h2 className="mt-4 text-[22px] leading-tight font-extrabold tracking-[-0.035em]">
            You are signed in, but access is not granted.
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            The account <span className="font-semibold text-ink">{user.email}</span> does not have{' '}
            {role === 'admin' ? 'administrator' : 'guide'} access. Sign out to use a different
            account.
          </p>
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={handleSignOut} className="btn btn-dark w-full">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
            <Link to="/dashboard" className="btn btn-light w-full">
              Go to traveller dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <RoleLoginForm role={role} onSuccess={() => navigate(redirectTo, { replace: true })} />
      )}
    </AuthPageShell>
  )
}
