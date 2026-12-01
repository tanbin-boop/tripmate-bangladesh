import { useCallback, useEffect, useState } from 'react'
import { fetchMyGuideProfile } from '../lib/guides'
import type { GuideProfile } from '../lib/guides'

export function useMyGuideProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<GuideProfile | null>(null)
  const [loading, setLoading] = useState(Boolean(userId))
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!userId) return

    let active = true

    fetchMyGuideProfile(userId).then((result) => {
      if (!active) return
      setProfile(result.data)
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [userId, reloadKey])

  const reload = useCallback(() => {
    setLoading(true)
    setReloadKey((value) => value + 1)
  }, [])

  return { profile, loading, error, reload, setProfile }
}
