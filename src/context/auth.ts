import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { AppRole } from '../lib/roles'

export type Profile = {
  id: string
  full_name: string | null
  phone: string | null
  bio: string | null
  avatar_url: string | null
  role: 'user' | 'guide' | 'admin'
  account_status: 'active' | 'suspended' | 'deactivated'
  created_at: string
  updated_at: string
}

export type ProfileInput = {
  full_name?: string
  phone?: string
  bio?: string
  avatar_url?: string
}

export type AuthResult = { error: string | null }

export type SignUpResult = AuthResult & { needsConfirmation: boolean }

export type AuthContextValue = {
  session: Session | null
  user: User | null
  profile: Profile | null
  roles: AppRole[]
  loading: boolean
  rolesLoading: boolean
  configured: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signInWithRole: (email: string, password: string, role: AppRole) => Promise<AuthResult>
  signUp: (input: { fullName: string; email: string; password: string }) => Promise<SignUpResult>
  signOut: () => Promise<void>
  updateProfile: (input: ProfileInput) => Promise<AuthResult>
  changePassword: (password: string) => Promise<AuthResult>
  requestPasswordReset: (email: string) => Promise<AuthResult>
  completePasswordReset: (password: string) => Promise<AuthResult>
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}
