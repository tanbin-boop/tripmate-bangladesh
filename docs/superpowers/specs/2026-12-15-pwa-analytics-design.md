# Design: PWA offline cache + analytics (Phase 14.3)

Status: approved · Date: 2026-12-15 · Size: small change

## Intent and why

Phase 14.3 in `DEVELOPMENT_STATUS.md` calls for (a) a PWA so repeat visitors load the
homepage offline / can add TripMate to their home screen, and (b) privacy-friendly
analytics so the project can see real visitor counts. Hard constraint from the owner:
**everything stays free**.

## Goals

- After a first visit, the homepage loads offline (and previously visited assets/pages
  serve from cache).
- A web app manifest gives the site an installable identity (name, theme color, icon).
- Analytics (Umami, free tier) can be enabled by setting two environment variables;
  with them unset, the site behaves exactly as today.

## Non-goals

- Full offline support for data pages (destinations/trips still need Supabase).
- Push notifications, background sync, or install prompts in the UI.
- A custom analytics dashboard — the free Umami Cloud dashboard is enough.

## Anti-goals

- Any paid service or new runtime dependency.
- Caching HTML so aggressively that a new deploy is masked by a stale service worker.

## Constraints

- No new npm dependency. The service worker is ~30 lines of platform API
  (`navigator.serviceWorker`, Cache Storage) — smaller than justifying a plugin.
- Service worker lives in `public/sw.js` (copied verbatim by Vite). Cache name carries a
  manual version constant, bumped on releases.
- Navigation requests are network-first with cache fallback, so deploys always win when
  online. Hashed `/assets/*` are cache-first (filenames change per build).
- Analytics is env-gated: `VITE_UMAMI_WEBSITE_ID` (required to enable) and optional
  `VITE_UMAMI_SCRIPT_URL` (defaults to Umami Cloud). Unset ⇒ no script injected.
- Must keep `npm run lint`, `npm test`, and `npm run build` green.

## Approaches considered

| Fork | Option | Trade-off | Chosen |
| --- | --- | --- | --- |
| PWA engine | **Hand-written `sw.js` + manifest** | Zero deps; manual cache-version bump | ✅ |
| | `vite-plugin-pwa` | Battle-tested precache; new build dependency for ~30 lines | |
| Analytics | **Umami Cloud free tier, env-gated** | Free; needs a free account + two env vars to activate | ✅ |
| | Plausible Cloud | Paid after trial — violates the free constraint | |
| | Self-hosted Umami | Needs a server the project doesn't have | |

## The how

1. **`public/manifest.webmanifest`** — name "TripMate Bangladesh", `theme_color` `#123B32`
   (matches the existing `theme-color` meta in `index.html`), `display: standalone`,
   SVG icon from `public/favicon.svg`.
   shortcut: SVG icon only — add 192/512 PNG icons when installability on all browsers matters.
2. **`public/sw.js`** — `CACHE = 'tripmate-v1'`. On `fetch`: navigation requests →
   network-first, cache the response, fall back to cached `/index.html` offline.
   Same-origin GETs for `/assets/` and `/images/` → cache-first, then network and store.
   Everything else passes through. `activate` deletes stale caches; `skipWaiting` +
   `clients.claim` for prompt updates.
3. **`src/lib/analytics.ts`** — pure `analyticsConfig(env)` returning
   `{ src, websiteId } | null`; `initAnalytics()` injects the Umami `<script async defer>`
   only when a website ID is present. Unit-tested (the only new logic).
4. **`src/main.tsx`** — call `initAnalytics()` and register `/sw.js` (production only,
   feature-detected) before rendering.
5. **`index.html`** — add `<link rel="manifest" href="/manifest.webmanifest" />`.
6. **`.env.example`** — document `VITE_UMAMI_WEBSITE_ID` / `VITE_UMAMI_SCRIPT_URL`.
7. **`DEVELOPMENT_STATUS.md`** — mark 14.3 code-complete; note the free Umami Cloud steps.

## What's left to the builder

- Exact manifest fields/copy and error tolerance in `initAnalytics` (never throw).
- Whether to precache `/` on `install` (keep it minimal: runtime caching only).

## Verification

- `npm run lint`, `npm test` (analytics helper tests), `npm run build`; confirm
  `dist/sw.js` and `dist/manifest.webmanifest` exist and `index.html` links the manifest.
- Manual (owner, production): set Umami env vars in Cloudflare, visit once, go offline
  (DevTools → Network → Offline), reload — homepage still loads.
