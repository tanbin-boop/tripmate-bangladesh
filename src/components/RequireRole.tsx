import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth'
import type { AppRole } from '../lib/roles'
import { hasPortalAccess } from '../lib/roles'

export function PortalLoading({ label = 'Checking your access' }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <span className="inline-flex items-center gap-3 text-[10px] font-bold tracking-[0.18em] text-muted uppercase">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-pine"
          aria-hidden="true"
        />
        {label}
      </span>
    </div>
  )
}

type RequireRoleProps = {
  role: AppRole
  loginPath: string
  children: ReactNode
}

export function RequireRole({ role, loginPath, children }: RequireRoleProps) {
  const { user, roles, loading, rolesLoading } = useAuth()
  const location = useLocation()

  if (loading || rolesLoading) {
    return <PortalLoading />
  }

  if (!user) {
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }

  if (!hasPortalAccess(roles, role)) {
    return <Navigate to={loginPath} replace state={{ from: location, denied: true }} />
  }

  return <>{children}</>
}
