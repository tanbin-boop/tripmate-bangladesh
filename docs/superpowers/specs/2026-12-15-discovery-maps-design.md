# Design: Maps on destination & guide pages (Phase 17, map part)

Status: approved · Date: 2026-12-15 · Size: small-medium change

## Intent and why

Phase 17 adds location context travellers can see: an interactive OpenStreetMap on
destination pages and guide profiles. The search-engine upgrade from the phase plan is
**deferred** — it only pays off past ~50 listings (today: 9 destinations), per the
status doc's own threshold.

## Goals

- Destination page: a "Where it is" map card with a pin for that destination.
- Guide profile: pins for the guide's service-area destinations inside the existing
  "Where they guide" section.
- Coordinates live in code (`src/data/destinationCoords.ts`, keyed by slug) — no SQL,
  no owner action. Unknown slugs are skipped silently.
- Map code lazy-loads (Leaflet) so it never touches the homepage bundle.

## Non-goals

- Meilisearch/Algolia or any search-engine service (deferred until >50 listings).
- Database coordinates, user-supplied pins, routing/directions, offline tiles.
- Bengali translation of map labels (OSM tiles are imagery; our headings stay English
  this increment, consistent with the remaining-page i18n sweep).

## Anti-goals

- A paid maps API key (Google Maps) — OpenStreetMap tiles are free.
- Default Leaflet marker images (broken under bundlers) — custom div pins instead.

## Constraints

- New dependency: `leaflet` (runtime) + `@types/leaflet` (dev). Justified: multi-pin
  fitting and popups are not practical with a bare OSM iframe embed.
- Tile layer: `https://tile.openstreetmap.org/{z}/{x}/{y}.png` with default attribution.
- `npm run lint`, `npm test`, `npm run build` green; map chunks code-split.

## Approaches considered

| Fork | Option | Trade-off | Chosen |
| --- | --- | --- | --- |
| Map engine | **Leaflet + OSM tiles** | Free, multi-pin fitBounds, lazy-loadable | ✅ |
| | OSM iframe embed | Zero deps; weak multi-pin, unstyleable, heavier UX | |
| Coordinates | **Code map keyed by slug** | Zero SQL; 9 entries by hand | ✅ |
| | DB lat/lng columns | Needs owner SQL re-run + seed edits | |

## The how

1. **`src/data/destinationCoords.ts`** — `Record<string, { lat: number; lng: number }>`
   for the 9 seeded slugs + pure `pinsForSlugs(items: Array<{slug,name}>): MapPin[]`
   (tested: known mapped, unknown skipped, order preserved).
2. **`src/components/MapCard.tsx`** — props `{ pins: MapPin[]; title?: string }`.
   Dynamically imports `leaflet` + `leaflet/dist/leaflet.css` in an effect, creates the
   map in a ref div (height ~320px), divIcon pins, `fitBounds` (single pin → zoom 12),
   attribution on, cleanup `map.remove()` on unmount. Renders `null` for zero pins.
3. **DestinationDetails** — lazy `MapCard` in a "Where it is" section near the top of
   the content area; renders only when the slug has coordinates.
4. **GuideDetails** — lazy `MapCard` inside "Where they guide" with pins for the guide's
   service areas (names from the destinations list).
5. **Docs** — status doc: Phase 17 map part shipped; search upgrade deferred with reason.

## What's left to the builder

- Exact placement/heading copy ("Where it is"), pin styling to match forest/lime tokens.
- Zoom controls position and scroll-zoom behaviour (disable scroll-wheel zoom to avoid
  page-scroll hijack; keep buttons).

## Verification

- `npm run lint`, `npm test` (coords helper tests), `npm run build` (leaflet chunk split).
- Visual (builder screenshots desktop+mobile via headless Chrome, then owner):
  destination page map with pin; guide profile map with area pins; no console errors;
  homepage bundle unchanged (no leaflet in initial chunks).
