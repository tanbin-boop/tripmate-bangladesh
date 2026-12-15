# Discovery Maps — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add OpenStreetMap cards (Leaflet, lazy-loaded) to destination pages and guide profiles using code-keyed coordinates — no SQL, no API key.

**Architecture:** `src/data/destinationCoords.ts` holds slug→lat/lng plus a pure `pinsForSlugs` helper; `src/components/MapCard.tsx` dynamically imports Leaflet, renders divIcon pins, fits bounds, cleans up on unmount; DestinationDetails and GuideDetails lazy-render it.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Leaflet (new runtime dep) + `@types/leaflet` (dev).

**Spec:** `docs/superpowers/specs/2026-12-15-discovery-maps-design.md`

## Global Constraints

- Free only: OpenStreetMap tiles, no API key. Search-engine upgrade deferred (needs >50 listings; today 9).
- Coordinates in code keyed by destination slug; unknown slugs skipped silently; zero pins ⇒ render nothing.
- Leaflet code-split: dynamic `import('leaflet')` inside MapCard only; homepage bundle must not include it.
- Scroll-wheel zoom disabled (buttons remain) so the map never hijacks page scroll.
- `npm run lint`, `npm test`, `npm run build` green at the end.

## Review Focus

- `pinsForSlugs` skips unknown slugs, preserves input order, handles empty input — pinned by Task 1 tests.
- All 9 seeded slugs have coordinates (no destination renders a missing map) — pinned by Task 1 test.
- MapCard unmount cleanup (`map.remove()`) prevents Leaflet double-init errors under StrictMode — Task 2 manual/code check.
- Tiles load from OSM with attribution visible — Task 3 screenshot check.
- Guide with zero known service areas renders no broken empty map — Task 3 screenshot/code check (`pins.length === 0` guard).

---

### Task 1: Coordinates data + pin helper

**Files:**
- Create: `src/data/destinationCoords.ts`
- Test: `src/data/destinationCoords.test.ts`

**Interfaces:**
- Produces:
  - `DESTINATION_COORDS: Record<string, { lat: number; lng: number }>` for slugs: bandarban, coxs-bazar, kuakata, old-dhaka, saint-martin, sajek-valley, sundarbans, sylhet, tanguar-haor.
  - `type MapPin = { lat: number; lng: number; label: string }`
  - `pinsForSlugs(items: Array<{ slug: string; name: string }>): MapPin[]`

- [ ] **Step 1: Write the failing tests** in `src/data/destinationCoords.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import { DESTINATION_COORDS, pinsForSlugs } from './destinationCoords'

describe('DESTINATION_COORDS', () => {
  it('covers all nine seeded destinations', () => {
    const slugs = [
      'bandarban', 'coxs-bazar', 'kuakata', 'old-dhaka', 'saint-martin',
      'sajek-valley', 'sundarbans', 'sylhet', 'tanguar-haor',
    ]
    for (const slug of slugs) {
      expect(DESTINATION_COORDS[slug], slug).toBeDefined()
      expect(DESTINATION_COORDS[slug]?.lat).toBeGreaterThan(20)
      expect(DESTINATION_COORDS[slug]?.lat).toBeLessThan(27)
    }
  })
})

describe('pinsForSlugs', () => {
  it('maps known slugs in order and skips unknown ones', () => {
    const pins = pinsForSlugs([
      { slug: 'sylhet', name: 'Sylhet' },
      { slug: 'unknown-place', name: 'Nowhere' },
      { slug: 'sajek-valley', name: 'Sajek Valley' },
    ])
    expect(pins.map((pin) => pin.label)).toEqual(['Sylhet', 'Sajek Valley'])
    expect(pins[0]?.lat).toBe(DESTINATION_COORDS['sylhet']?.lat)
  })

  it('returns [] for empty input', () => {
    expect(pinsForSlugs([])).toEqual([])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/data/destinationCoords.test.ts`
Expected: FAIL — cannot find module `./destinationCoords`.

- [ ] **Step 3: Create `src/data/destinationCoords.ts`**

Approximate town/area centres (Bangladesh bounds lat 20–27, lng 88–93):
bandarban 22.1953,92.2184 · coxs-bazar 21.4415,92.0058 · kuakata 21.4819,90.1221 ·
old-dhaka 23.7169,90.4142 · saint-martin 20.5977,92.3102 · sajek-valley 23.3833,92.3030 ·
sundarbans 21.9497,89.1833 · sylhet 24.8949,91.8687 · tanguar-haor 25.0739,91.6660.
Header comment: hand-maintained, add entries with new destinations.

- [ ] **Step 4: Run tests + lint**

Run: `npx vitest run src/data/destinationCoords.test.ts && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/destinationCoords.ts src/data/destinationCoords.test.ts
git commit -m "Add destination coordinates and pin helper"
```

---

### Task 2: MapCard component (Leaflet, lazy)

**Files:**
- Create: `src/components/MapCard.tsx`
- Modify: `package.json` + `package-lock.json` (leaflet, @types/leaflet)

**Interfaces:**
- Consumes: `MapPin` (Task 1).
- Produces: default/named `MapCard({ pins, className? })` rendering `null` when `pins.length === 0`.

- [ ] **Step 1: Install Leaflet**

Run: `npm install leaflet && npm install -D @types/leaflet`
Expected: both added to package.json.

- [ ] **Step 2: Implement `src/components/MapCard.tsx`**

- Props `{ pins: MapPin[] }`; if empty return `null` (before hooks? hooks order: declare hooks first, early return after — keep hooks unconditional: useRef/useEffect, then `if (pins.length === 0) return null` before effect body renders div).
- Effect: `let cancelled = false; let map: L.Map | null = null`; async import leaflet + `leaflet/dist/leaflet.css`; guard `containerRef.current` + cancelled; create map with `{ scrollWheelZoom: false }`, OSM tile layer `https://tile.openstreetmap.org/{z}/{x}/{y}.png` attribution `© OpenStreetMap contributors`; divIcon pins (lime dot with forest ring via inline HTML string); popup with label (escape not needed — labels are our own destination names); single pin → `setView(pin, 11)`, multiple → `fitBounds` with padding 32, maxZoom 12. Cleanup: `map?.remove()`.
- Container div: `h-72 w-full rounded-2xl` (ref). Card wrapper styling is the caller's job.

Note: Leaflet CSS import inside the dynamic import keeps it in the lazy chunk.

- [ ] **Step 3: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS; build output shows a separate leaflet chunk (not in `index-*.js` entry).

- [ ] **Step 4: Commit**

```bash
git add src/components/MapCard.tsx package.json package-lock.json
git commit -m "Add lazy Leaflet map card with div pins"
```

---

### Task 3: Integrate maps, docs, visual verification

**Files:**
- Modify: `src/pages/DestinationDetails.tsx` (lazy MapCard "Where it is" section)
- Modify: `src/pages/GuideDetails.tsx` (map inside "Where they guide")
- Modify: `DEVELOPMENT_STATUS.md`

**Interfaces:**
- Consumes: `MapCard`, `pinsForSlugs`, `DESTINATION_COORDS` (Tasks 1–2).

- [ ] **Step 1: DestinationDetails** — lazy-import MapCard (`const MapCard = lazy(...)` like other pages); compute pin from the destination slug (`pinsForSlugs([{ slug: destination.slug, name: destination.name }])`); render a "Where it is" section (eyebrow + heading matching page patterns) near the top of the content area when a pin exists.

- [ ] **Step 2: GuideDetails** — inside the existing "Where they guide" section, render lazy `MapCard` with `pinsForSlugs(areaNames)` below the area chips; renders nothing when no known areas.

- [ ] **Step 3: Visual verification (builder)** — start dev server, screenshot with headless Chrome (desktop 1440 + mobile 390, waiting for render): destination page shows map+pin; guide profile shows area pins; no console errors; homepage screenshot unchanged (no map code in entry). Fix any layout issue, re-shoot once.

- [ ] **Step 4: Update `DEVELOPMENT_STATUS.md`** — Phase 17 map part shipped; search upgrade deferred (>50 threshold); test count (80 + 3 new = 83) in both places; current-phase line.

- [ ] **Step 5: Verify and commit**

Run: `npm run lint && npm test && npm run build`
Expected: all PASS.

```bash
git add src/pages/DestinationDetails.tsx src/pages/GuideDetails.tsx DEVELOPMENT_STATUS.md
git commit -m "Show maps on destination and guide pages"
```

---

## Self-Review notes

- **Spec coverage:** coords + helper (Task 1), MapCard (Task 2), both integrations (Task 3), docs/search-deferral (Task 3 Step 4). All spec items covered.
- **Type consistency:** `MapPin`, `pinsForSlugs`, `DESTINATION_COORDS`, `MapCard` props identical across tasks.
- **Review Focus:** helper/coverage tests in Task 1; StrictMode cleanup + tiles + zero-pin guard are Task 2/3 checks (no DOM harness in repo).
- **Proportion:** plan pins signatures and values, not Leaflet boilerplate bodies.
