import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { AuthContext } from './auth'
import type { AuthResult, Profile, ProfileInput, SignUpResult } from './auth'
import { authErrorMessage } from '../lib/auth-errors'
import type { AppRole } from '../lib/roles'
import { hasPortalAccess, toAppRoles } from '../lib/roles'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [roles, setRoles] = useState<AppRole[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [rolesLoading, setRolesLoading] = useState(isSupabaseConfigured)

  const loadProfile = useCallback(async (nextUser: User) => {
    if (!isSupabaseConfigured) return

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', nextUser.id)
      .maybeSingle()

    if (error) {
      setProfile(null)
      return
    }

    if (data) {
      setProfile(data as Profile)
      return
    }

    const fullName =
      typeof nextUser.user_metadata?.full_name === 'string' ? nextUser.user_metadata.full_name : ''

    const { data: created, error: createError } = await supabase
      .from('profiles')
      .upsert({ id: nextUser.id, full_name: fullName }, { onConflict: 'id' })
      .select('*')
      .single()

    if (createError || !created) {
      setProfile(null)
      return
    }

    setProfile(created as Profile)
  }, [])

  const loadRoles = useCallback(async (nextUser: User) => {
    if (!isSupabaseConfigured) return

    setRolesLoading(true)

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', nextUser.id)

      if (error) {
        setRoles([])
        return
      }

      setRoles(toAppRoles(data))
    } finally {
      setRolesLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true

    void (async () => {
      try {
        const { data } = await supabase.auth.getSession()
        if (!active) return

        setSession(data.session)
        setUser(data.session?.user ?? null)

        if (data.session?.user) {
          await Promise.all([loadProfile(data.session.user), loadRoles(data.session.user)])
        } else {
          setRoles([])
          setRolesLoading(false)
        }
      } catch {
        if (active) setRolesLoading(false)
      } finally {
        if (active) setLoading(false)
      }
    })()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)

      if (nextSession?.user) {
        void loadProfile(nextSession.user)
        void loadRoles(nextSession.user)
      } else {
        setProfile(null)
        setRoles([])
        setRolesLoading(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile, loadRoles])

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Authentication is not configured yet.' }
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? authErrorMessage(error.message) : null }
  }, [])

  const signInWithRole = useCallback(
    async (email: string, password: string, requiredRole: AppRole): Promise<AuthResult> => {
      if (!isSupabaseConfigured) {
        return { error: 'Authentication is not configured yet.' }
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password })

      if (error) {
        return { error: authErrorMessage(error.message) }
      }

      if (!data.user) {
        await supabase.auth.signOut()
        return { error: 'Could not sign you in. Please try again.' }
      }

      const { data: roleRows, error: rolesError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id)

      if (rolesError) {
        await supabase.auth.signOut()
        return { error: 'Could not verify your access. Please try again.' }
      }

      const nextRoles = toAppRoles(roleRows)

      if (!hasPortalAccess(nextRoles, requiredRole)) {
        await supabase.auth.signOut()
        return {
          error:
            requiredRole === 'admin'
              ? 'This account does not have administrator access.'
              : 'This account does not have guide access. Contact TripMate if this is a mistake.',
        }
      }

      setRoles(nextRoles)
      setRolesLoading(false)
      return { error: null }
    },
    [],
  )

  const signUp = useCallback(
    async (input: {
      fullName: string
      email: string
      password: string
    }): Promise<SignUpResult> => {
      if (!isSupabaseConfigured) {
        return { error: 'Authentication is not configured yet.', needsConfirmation: false }
      }

      const { data, error } = await supabase.auth.signUp({
        email: input.email,
        password: input.password,
        options: { data: { full_name: input.fullName } },
      })

      if (error) {
        return { error: authErrorMessage(error.message), needsConfirmation: false }
      }

      return { error: null, needsConfirmation: !data.session }
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return
    await supabase.auth.signOut()
    setProfile(null)
    setRoles([])
    setRolesLoading(false)
  }, [])

  const updateProfile = useCallback(
    async (input: ProfileInput): Promise<AuthResult> => {
      if (!user) return { error: 'You need to be signed in to update your profile.' }

      const { data, error } = await supabase
        .from('profiles')
        .update(input)
        .eq('id', user.id)
        .select('*')
        .single()

      if (error || !data) {
        return { error: 'Could not save your profile. Please try again.' }
      }

      setProfile(data as Profile)
      return { error: null }
    },
    [user],
  )

  const changePassword = useCallback(
    async (password: string): Promise<AuthResult> => {
      if (!user) return { error: 'You need to be signed in to change your password.' }

      const { error } = await supabase.auth.updateUser({ password })
      return { error: error ? authErrorMessage(error.message) : null }
    },
    [user],
  )

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Authentication is not configured yet.' }
    }

    const base = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${base}/reset-password`,
    })

    return { error: error ? authErrorMessage(error.message) : null }
  }, [])

  const completePasswordReset = useCallback(async (password: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Authentication is not configured yet.' }
    }

    const { error } = await supabase.auth.updateUser({ password })
    return { error: error ? authErrorMessage(error.message) : null }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user) return
    await Promise.all([loadProfile(user), loadRoles(user)])
  }, [user, loadProfile, loadRoles])

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      roles,
      loading,
      rolesLoading,
      configured: isSupabaseConfigured,
      signIn,
      signInWithRole,
      signUp,
      signOut,
      updateProfile,
      changePassword,
      requestPasswordReset,
      completePasswordReset,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      roles,
      loading,
      rolesLoading,
      signIn,
      signInWithRole,
      signUp,
      signOut,
      updateProfile,
      changePassword,
      requestPasswordReset,
      completePasswordReset,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
