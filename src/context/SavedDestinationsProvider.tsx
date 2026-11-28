import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './auth'
import { SavedDestinationsContext } from './saved-destinations'
import type { SavedToggleResult } from './saved-destinations'

type SavedState = {
  userId: string | null
  ids: string[]
}

const EMPTY_IDS: string[] = []

export function SavedDestinationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [state, setState] = useState<SavedState>({ userId: null, ids: [] })

  const savedIds = user && state.userId === user.id ? state.ids : EMPTY_IDS
  const loading = user !== null && state.userId !== user.id

  useEffect(() => {
    if (!user) return

    const userId = user.id
    let active = true

    async function load() {
      const { data } = await supabase
        .from('saved_destinations')
        .select('destination_id')
        .eq('user_id', userId)

      if (!active) return

      setState({
        userId,
        ids: (data ?? []).map((row) => row.destination_id as string),
      })
    }

    void load()

    return () => {
      active = false
    }
  }, [user])

  const isSaved = useCallback(
    (destinationId: string) => savedIds.includes(destinationId),
    [savedIds],
  )

  const toggleSaved = useCallback(
    async (destinationId: string): Promise<SavedToggleResult> => {
      if (!user) {
        return { error: 'You need to be signed in.', saved: false }
      }

      const currentlySaved = savedIds.includes(destinationId)

      if (currentlySaved) {
        const { error } = await supabase
          .from('saved_destinations')
          .delete()
          .eq('user_id', user.id)
          .eq('destination_id', destinationId)

        if (error) {
          return { error: 'Could not remove this destination. Please try again.', saved: true }
        }

        setState((previous) =>
          previous.userId === user.id
            ? { ...previous, ids: previous.ids.filter((id) => id !== destinationId) }
            : previous,
        )

        return { error: null, saved: false }
      }

      const { error } = await supabase
        .from('saved_destinations')
        .insert({ user_id: user.id, destination_id: destinationId })

      if (error) {
        return { error: 'Could not save this destination. Please try again.', saved: false }
      }

      setState((previous) =>
        previous.userId === user.id
          ? { ...previous, ids: [...previous.ids, destinationId] }
          : previous,
      )

      return { error: null, saved: true }
    },
    [user, savedIds],
  )

  const value = useMemo(
    () => ({ savedIds, loading, isSaved, toggleSaved }),
    [savedIds, loading, isSaved, toggleSaved],
  )

  return (
    <SavedDestinationsContext.Provider value={value}>
      {children}
    </SavedDestinationsContext.Provider>
  )
}
