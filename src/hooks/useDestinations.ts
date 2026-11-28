import { useCallback, useEffect, useState } from 'react'
import { fetchDestinations } from '../lib/destinations'
import type { DestinationRecord } from '../lib/destinations'

export function useDestinations() {
  const [data, setData] = useState<DestinationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [usingFallback, setUsingFallback] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const result = await fetchDestinations()
        if (!active) return
        setData(result.data)
        setError(result.error ?? '')
        setUsingFallback(result.usingFallback)
        setLoading(false)
      } catch {
        if (!active) return
        setError('Could not load destinations. Check your connection and try again.')
        setUsingFallback(false)
        setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [reloadKey])

  const reload = useCallback(() => {
    setLoading(true)
    setReloadKey((value) => value + 1)
  }, [])

  return { data, loading, error, usingFallback, reload }
}
