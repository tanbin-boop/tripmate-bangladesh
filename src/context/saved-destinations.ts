import { createContext, useContext } from 'react'

export type SavedToggleResult = {
  error: string | null
  saved: boolean
}

export type SavedDestinationsContextValue = {
  savedIds: string[]
  loading: boolean
  isSaved: (destinationId: string) => boolean
  toggleSaved: (destinationId: string) => Promise<SavedToggleResult>
}

export const SavedDestinationsContext = createContext<SavedDestinationsContextValue | null>(null)

export function useSavedDestinations() {
  const context = useContext(SavedDestinationsContext)
  if (!context) {
    throw new Error('useSavedDestinations must be used inside a SavedDestinationsProvider')
  }
  return context
}
