import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { LanguageContext, parseLang, resolve } from '../context/language'
import type { Lang } from '../context/language'

const STORAGE_KEY = 'tripmate-lang'

function readStoredLang(): Lang {
  try {
    return parseLang(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return 'en'
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang)

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Persistence is best-effort (private mode, storage full).
    }
  }, [])

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: (key: Parameters<typeof resolve>[0]) => resolve(key, lang),
    }),
    [lang, setLang],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
