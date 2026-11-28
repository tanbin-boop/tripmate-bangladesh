import { createContext, useContext } from 'react'

export type AuthMode = 'login' | 'signup'

export type AuthModalContextValue = {
  mode: AuthMode | null
  openAuth: (mode: AuthMode) => void
  closeAuth: () => void
}

export const AuthModalContext = createContext<AuthModalContextValue | null>(null)

export function useAuthModal() {
  const context = useContext(AuthModalContext)
  if (!context) {
    throw new Error('useAuthModal must be used inside an AuthModalProvider')
  }
  return context
}
