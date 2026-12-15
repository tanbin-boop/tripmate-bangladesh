# PWA Offline Cache + Analytics — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an offline-capable PWA shell (hand-written service worker + manifest, no new dependency) and env-gated free Umami analytics.

**Architecture:** `public/sw.js` caches navigations network-first (offline falls back to cached `/index.html`) and same-origin assets cache-first; `src/lib/analytics.ts` injects the Umami script only when `VITE_UMAMI_WEBSITE_ID` is set; `src/main.tsx` wires both, production-only.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, oxlint. No new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-15-pwa-analytics-design.md`

## Global Constraints

- Everything stays free. No paid service, no new npm dependency.
- Analytics disabled unless `VITE_UMAMI_WEBSITE_ID` is set (non-empty after trim). Optional `VITE_UMAMI_SCRIPT_URL` defaults to `https://cloud.umami.is/script.js`.
- Service worker registered only in production (`import.meta.env.PROD`) and only when `navigator.serviceWorker` exists.
- Cache name `tripmate-v1` in `public/sw.js`; bump the version suffix on releases.
- `npm run lint`, `npm test`, `npm run build` must pass at the end; `dist/sw.js` and `dist/manifest.webmanifest` must exist.

## Review Focus

- Website ID unset, empty, or whitespace-only ⇒ analytics config is `null` and nothing is injected (pinned by Task 1 tests).
- A custom script URL is honored; a blank one falls back to the Umami Cloud default (pinned by Task 1 tests).
- `initAnalytics` called twice injects the script at most once (guard in Task 1).
- Offline navigation serves the cached homepage shell; online deploys are never masked (network-first) — verified manually in Task 2 (DevTools offline reload).
- Dev server must not register the service worker (stale-cache footgun) — `PROD` guard in Task 2.

---

### Task 1: Analytics config helper

**Files:**
- Create: `src/lib/analytics.ts`
- Test: `src/lib/analytics.test.ts`

**Interfaces:**
- Produces:
  - `analyticsConfig(env: { umamiWebsiteId?: string; umamiScriptUrl?: string }): { src: string; websiteId: string } | null`
  - `initAnalytics(): void` — injects the Umami script at most once; no-op when unconfigured; never throws.

- [ ] **Step 1: Write the failing tests** in `src/lib/analytics.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import { analyticsConfig } from './analytics'

describe('analyticsConfig', () => {
  it('returns null when the website id is missing or blank', () => {
    expect(analyticsConfig({})).toBeNull()
    expect(analyticsConfig({ umamiWebsiteId: '' })).toBeNull()
    expect(analyticsConfig({ umamiWebsiteId: '   ' })).toBeNull()
  })

  it('defaults the script URL to Umami Cloud', () => {
    expect(analyticsConfig({ umamiWebsiteId: 'abc-123' })).toEqual({
      src: 'https://cloud.umami.is/script.js',
      websiteId: 'abc-123',
    })
  })

  it('honors a custom script URL and trims values', () => {
    expect(
      analyticsConfig({
        umamiWebsiteId: '  abc-123 ',
        umamiScriptUrl: ' https://example.com/umami.js ',
      }),
    ).toEqual({ src: 'https://example.com/umami.js', websiteId: 'abc-123' })
  })

  it('falls back to the default when the script URL is blank', () => {
    expect(
      analyticsConfig({ umamiWebsiteId: 'abc-123', umamiScriptUrl: '  ' })?.src,
    ).toBe('https://cloud.umami.is/script.js')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/analytics.test.ts`
Expected: FAIL — cannot find module `./analytics`.

- [ ] **Step 3: Implement `src/lib/analytics.ts`**

`analyticsConfig`: trim both inputs; empty websiteId ⇒ `null`; empty scriptUrl ⇒ default `https://cloud.umami.is/script.js`. `initAnalytics`: read `import.meta.env.VITE_UMAMI_WEBSITE_ID` / `VITE_UMAMI_SCRIPT_URL`, resolve config, return early if null; guard with a module-level `injected` boolean; create `<script async defer src data-website-id>` and append to `document.head`; wrap in try/catch (never throw).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/analytics.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/analytics.ts src/lib/analytics.test.ts
git commit -m "Add env-gated Umami analytics helper"
```

---

### Task 2: PWA assets and app wiring

**Files:**
- Create: `public/manifest.webmanifest`
- Create: `public/sw.js`
- Modify: `index.html` (manifest link)
- Modify: `src/main.tsx` (initAnalytics + SW registration)

**Interfaces:**
- Consumes: `initAnalytics()` from Task 1.

- [ ] **Step 1: Create `public/manifest.webmanifest`**

```json
{
  "name": "TripMate Bangladesh",
  "short_name": "TripMate",
  "description": "Plan trips across Bangladesh and estimate costs in taka.",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#F8F8F3",
  "theme_color": "#123B32",
  "icons": [
    { "src": "/favicon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" }
  ]
}
```

- [ ] **Step 2: Create `public/sw.js`**

Cache name `tripmate-v1`. `install`: `skipWaiting()`. `activate`: delete caches not matching the current name, `clients.claim()`. `fetch` (GET only): if `request.mode === 'navigate'` → network-first, cache a clone, on failure serve cached `/index.html`; else if same-origin and pathname starts with `/assets/` or `/images/` → cache-first, populate cache on miss; otherwise ignore. Add a one-line comment: `// shortcut: manual cache version in CACHE name; bump on release.`

- [ ] **Step 3: Link the manifest in `index.html`** (after the favicon link, line 5):

```html
<link rel="manifest" href="/manifest.webmanifest" />
```

- [ ] **Step 4: Wire `src/main.tsx`**

Import `initAnalytics`; call it before render. Register the worker only when
`import.meta.env.PROD && 'serviceWorker' in navigator`, with errors swallowed:

```ts
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}
```

- [ ] **Step 5: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS; confirm `dist/sw.js` and `dist/manifest.webmanifest` exist (`ls dist`).

Manual check (Review Focus, offline navigation): `npm run preview`, visit once, DevTools → Network → Offline → reload; homepage shell loads. Dev server (`npm run dev`) must not register a worker (no SW in DevTools → Application).

- [ ] **Step 6: Commit**

```bash
git add public/manifest.webmanifest public/sw.js index.html src/main.tsx
git commit -m "Add PWA manifest, service worker, and app wiring"
```

---

### Task 3: Env docs and status doc

**Files:**
- Modify: `.env.example`
- Modify: `DEVELOPMENT_STATUS.md`

**Interfaces:**
- Consumes: env var names from Task 1.

- [ ] **Step 1: Document the vars in `.env.example`**

```
# Optional analytics (Umami Cloud free tier). Leave blank to disable.
# Create a free account at cloud.umami.is, add this site, copy the Website ID.
VITE_UMAMI_WEBSITE_ID=
# Optional: self-hosted/alternate Umami script URL. Blank = Umami Cloud default.
VITE_UMAMI_SCRIPT_URL=
```

- [ ] **Step 2: Update `DEVELOPMENT_STATUS.md`**

Mark Phase 14.3 **Code complete; verify**; note PWA offline homepage cache (hand-written `sw.js`, `tripmate-v1`) and env-gated Umami analytics plus the Cloudflare env-var activation steps; update the test count (52 + 4 = 56) in both places it appears.

- [ ] **Step 3: Verify and commit**

Run: `npm run lint && npm test && npm run build`
Expected: all PASS.

```bash
git add .env.example DEVELOPMENT_STATUS.md
git commit -m "Document PWA and analytics configuration"
```

---

## Self-Review notes

- **Spec coverage:** manifest (Task 2 Step 1), service worker rules (Task 2 Step 2), analytics helper + gating (Task 1), wiring (Task 2 Steps 3–4), env docs + status (Task 3). All spec items have a task.
- **Type consistency:** `analyticsConfig` / `initAnalytics` named identically in Tasks 1–2; env var names match across Tasks 1 and 3.
- **Review Focus:** blank/missing ID and custom/default URL pinned by Task 1 tests; inject-once guard in Task 1 Step 3; offline navigation + dev no-register are Task 2 Step 5 manual checks (no DOM/SW test harness in this repo).
- **Proportion:** plan is shorter than the code it describes; bodies omitted where signature + tests determine behavior.
