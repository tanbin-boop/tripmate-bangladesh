import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { AuthContext } from './auth'
import type { AuthResult, Profile, ProfileInput, SignUpResult } from './auth'
import { authErrorMessage } from '../lib/auth-errors'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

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

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setSession(data.session)
        setUser(data.session?.user ?? null)
        if (data.session?.user) void loadProfile(data.session.user)
        setLoading(false)
      })
      .catch(() => {
        if (active) setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      if (nextSession?.user) {
        void loadProfile(nextSession.user)
      } else {
        setProfile(null)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Authentication is not configured yet.' }
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? authErrorMessage(error.message) : null }
  }, [])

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

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user)
  }, [user, loadProfile])

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      configured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      updateProfile,
      changePassword,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      loading,
      signIn,
      signUp,
      signOut,
      updateProfile,
      changePassword,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
