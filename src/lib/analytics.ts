const DEFAULT_SCRIPT_URL = 'https://cloud.umami.is/script.js'

export type AnalyticsEnv = {
  umamiWebsiteId?: string
  umamiScriptUrl?: string
}

export function analyticsConfig(env: AnalyticsEnv) {
  const websiteId = env.umamiWebsiteId?.trim()
  if (!websiteId) return null

  const src = env.umamiScriptUrl?.trim() || DEFAULT_SCRIPT_URL
  return { src, websiteId }
}

let injected = false

export function initAnalytics() {
  if (injected) return

  try {
    const config = analyticsConfig({
      umamiWebsiteId: import.meta.env.VITE_UMAMI_WEBSITE_ID,
      umamiScriptUrl: import.meta.env.VITE_UMAMI_SCRIPT_URL,
    })
    if (!config) return

    const script = document.createElement('script')
    script.async = true
    script.defer = true
    script.src = config.src
    script.dataset.websiteId = config.websiteId
    document.head.appendChild(script)
    injected = true
  } catch {
    // Analytics must never break the app.
  }
}
