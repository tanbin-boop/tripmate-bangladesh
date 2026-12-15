// TripMate service worker — offline homepage shell.
// shortcut: manual cache version in CACHE name; bump the suffix on releases.
const CACHE = 'tripmate-v2'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE)
        const response = await fetch('/index.html')
        if (!response.ok) return

        const html = await response.text()
        await cache.put(
          '/index.html',
          new Response(html, { headers: { 'Content-Type': 'text/html' } }),
        )

        // Precache everything the shell references so the first offline
        // visit works: HTML assets first, then URLs referenced from CSS.
        const urls = new Set(['/index.html'])
        for (const match of html.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)) {
          urls.add(match[1])
        }
        for (const cssUrl of [...urls].filter((url) => url.endsWith('.css'))) {
          try {
            const css = await (await fetch(cssUrl)).text()
            for (const match of css.matchAll(/url\((\/[^)]+)\)/g)) {
              urls.add(match[1].replace(/^['"]|['"]$/g, ''))
            }
          } catch {
            // Best-effort precache only.
          }
        }
        await Promise.all(
          [...urls].map(async (url) => {
            try {
              await cache.add(url)
            } catch {
              // One missing asset must not sink the whole precache.
            }
          }),
        )
      } catch {
        // Precache is best-effort; runtime caching below still applies.
      }
    })(),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request)
          if (response.ok) {
            const cache = await caches.open(CACHE)
            await cache.put('/index.html', response.clone())
          }
          return response
        } catch {
          const cache = await caches.open(CACHE)
          return (await cache.match('/index.html')) || Response.error()
        }
      })(),
    )
    return
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/images/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE)
        const cached = await cache.match(request)
        if (cached) return cached
        const response = await fetch(request)
        if (response.ok) await cache.put(request, response.clone())
        return response
      })(),
    )
  }
})
