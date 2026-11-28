import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { AuthModalContext } from './auth-modal'
import type { AuthMode } from './auth-modal'

export function AuthModalProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<AuthMode | null>(null)

  const openAuth = useCallback((next: AuthMode) => setMode(next), [])
  const closeAuth = useCallback(() => setMode(null), [])

  const value = useMemo(() => ({ mode, openAuth, closeAuth }), [mode, openAuth, closeAuth])

  return <AuthModalContext.Provider value={value}>{children}</AuthModalContext.Provider>
}
