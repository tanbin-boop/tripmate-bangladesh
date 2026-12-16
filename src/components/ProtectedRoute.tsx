import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-canvas pt-20">
        <span className="inline-flex items-center gap-3 text-[10px] font-bold tracking-[0.18em] text-muted uppercase">
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-pine"
            aria-hidden="true"
          />
          Checking your session
        </span>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <>{children}</>
}
