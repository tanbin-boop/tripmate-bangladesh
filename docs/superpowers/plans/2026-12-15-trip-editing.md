# Trip Editing & Itinerary Editor — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let owners edit trip details (reschedule, retitle, status, destination) and their day-by-day itinerary in place, plus dashboard spend/next-trip reporting.

**Architecture:** Extend `src/lib/trips.ts` with owner-scoped update/itinerary CRUD + tested pure validators/reorder helper; TripDetails gains an inline edit panel and per-item itinerary controls; Dashboard gains two summary cards. No SQL changes.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, oxlint, Supabase JS.

**Spec:** `docs/superpowers/specs/2026-12-15-trip-editing-design.md`

## Global Constraints

- No SQL changes; owner policies on `trips`/`itinerary_items` already allow updates.
- All writes scoped `.eq('id', …).eq('user_id', userId)` (itinerary via `trip_id` + trip ownership verified by RLS join policy).
- Trip status ∈ `draft|planned|completed|cancelled`; dates ordered when both set; travellers ≥ 1; item cost ≥ 0.
- Budget breakdown and guide-booking sync untouched; itinerary costs do not rewrite budget lines.
- `npm run lint`, `npm test`, `npm run build` green at the end.

## Review Focus

- End date before start date rejected — pinned by Task 1 tests.
- Travellers < 1 and negative item cost rejected — pinned by Task 1 tests.
- Move up/down at list boundaries is a no-op returning null (UI disables buttons) — pinned by Task 1 tests.
- Destination change keeps itinerary items (documented in UI helper text) — Task 2 manual check.
- Edit panel validation errors surface inline, never silent — Task 2/3 code + build check.

---

### Task 1: Trip update + itinerary data layer

**Files:**
- Modify: `src/lib/trips.ts`
- Test: `src/lib/trips.test.ts` (create)

**Interfaces:**
- Produces:
  - Types: `TripPatch { title?, destinationId?, origin?, startDate?, endDate?, travellers?, status?, notes? }`, `ItineraryInput { dayNumber, startTime?, title, location?, notes?, cost? }`, `TripStatus` union.
  - Pure: `validateTripPatch(patch): string | null`, `validateItineraryInput(input): string | null`, `neighborSwap<T extends {id:string}>(items: T[], itemId: string, direction: 'up'|'down'): [T, T] | null` (returns the pair whose sort_order values to swap; items assumed sorted by sort_order within the day).
  - Async: `updateTrip(userId, tripId, patch)`, `createItineraryItem(tripId, input)`, `updateItineraryItem(itemId, input)`, `deleteItineraryItem(itemId)`, `moveItineraryItem(tripId, itemId, direction)`.

- [ ] **Step 1: Write the failing tests** in `src/lib/trips.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import { neighborSwap, validateItineraryInput, validateTripPatch } from './trips'

describe('validateTripPatch', () => {
  it('accepts a valid patch', () => {
    expect(validateTripPatch({ title: 'Sajek again', startDate: '2026-12-20', endDate: '2026-12-22', travellers: 3, status: 'planned' })).toBeNull()
  })

  it('rejects end before start, zero travellers, and bad status', () => {
    expect(validateTripPatch({ startDate: '2026-12-22', endDate: '2026-12-20' })).not.toBeNull()
    expect(validateTripPatch({ travellers: 0 })).not.toBeNull()
    expect(validateTripPatch({ status: 'bogus' as never })).not.toBeNull()
  })

  it('allows one-sided dates', () => {
    expect(validateTripPatch({ startDate: '2026-12-20' })).toBeNull()
  })
})

describe('validateItineraryInput', () => {
  it('requires a title, day ≥ 1, and non-negative cost', () => {
    expect(validateItineraryInput({ dayNumber: 1, title: 'Sunrise hike' })).toBeNull()
    expect(validateItineraryInput({ dayNumber: 1, title: ' ' })).not.toBeNull()
    expect(validateItineraryInput({ dayNumber: 0, title: 'X' })).not.toBeNull()
    expect(validateItineraryInput({ dayNumber: 1, title: 'X', cost: -1 })).not.toBeNull()
  })
})

describe('neighborSwap', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

  it('returns the adjacent pair for up/down', () => {
    expect(neighborSwap(items, 'b', 'up')?.map((i) => i.id)).toEqual(['a', 'b'])
    expect(neighborSwap(items, 'b', 'down')?.map((i) => i.id)).toEqual(['b', 'c'])
  })

  it('returns null at boundaries and for unknown ids', () => {
    expect(neighborSwap(items, 'a', 'up')).toBeNull()
    expect(neighborSwap(items, 'c', 'down')).toBeNull()
    expect(neighborSwap(items, 'zzz', 'up')).toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/trips.test.ts`
Expected: FAIL — cannot find module/functions.

- [ ] **Step 3: Implement in `src/lib/trips.ts`**

Validators + `neighborSwap` pure. Async (mirror `deleteTrip` conventions, all writes also `.eq('user_id', userId)` where the table has it; itinerary writes rely on the trip-ownership RLS join policy plus `trip_id` scoping):
- `updateTrip`: validate → `trips.update({...mapped snake_case, updated_at: now}).eq('id', tripId).eq('user_id', userId)`.
- `createItineraryItem`: validate → insert with `sort_order` = max existing in that day + 1 (query count/max first; simpler: insert then nothing — use `(select max)` via ordering fetch of ids+sort_order for the day).
- `updateItineraryItem`: validate → update by id.
- `deleteItineraryItem`: delete by id.
- `moveItineraryItem`: fetch day siblings ordered by sort_order, `neighborSwap`, swap their `sort_order` values with two updates; no-op when null.

- [ ] **Step 4: Run tests + lint**

Run: `npx vitest run src/lib/trips.test.ts && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/trips.ts src/lib/trips.test.ts
git commit -m "Add trip update and itinerary editing data layer"
```

---

### Task 2: Trip edit panel on TripDetails

**Files:**
- Modify: `src/pages/TripDetails.tsx`

**Interfaces:**
- Consumes: `updateTrip` (Task 1); destinations via existing `useDestinations` patterns.

- [ ] **Step 1: Add Edit trip button** in the header actions row (Pencil icon, `btn btn-light btn-sm`), toggling an edit panel rendered below the header (above stats grid).

- [ ] **Step 2: Build the panel form** — fields: title (text), destination (select from destinations, value = destination id; note text: "Changing destination keeps your current itinerary items — edit them below."), origin (text/select from `origins`), start/end date inputs, travellers (number ≥1), status select (draft/planned/completed/cancelled), notes textarea. Prefill from `trip`. Save → `validateTripPatch` inline errors → `updateTrip(user.id, trip.id, patch)` → on success reload trip (existing reload mechanism) + toast "Trip updated."; Cancel closes without changes.

- [ ] **Step 3: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS.

- [ ] **Step 4: Commit**

```bash
git add src/pages/TripDetails.tsx
git commit -m "Add inline trip edit panel with rescheduling"
```

---

### Task 3: Itinerary editor on TripDetails

**Files:**
- Modify: `src/pages/TripDetails.tsx`

**Interfaces:**
- Consumes: itinerary CRUD (Task 1).

- [ ] **Step 1: Per-item controls** — each existing itinerary row gains Edit / Delete / Move up / Move down buttons (icon buttons with aria-labels; move disabled at day boundaries using `neighborSwap` on the day's slices). Edit swaps the row into an inline form (title, time, location, cost, notes; day stays fixed in edit). Delete uses two-step inline confirm. Save → `updateItineraryItem` → local state update.

- [ ] **Step 2: Add-activity form** — at the end of the itinerary list (also shown when empty, replacing the "editor arrives later" copy): day number (number input, default = max day or 1), title, start time, location, cost, notes. Submit → `createItineraryItem` → append + sort locally.

- [ ] **Step 3: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS.

- [ ] **Step 4: Commit**

```bash
git add src/pages/TripDetails.tsx
git commit -m "Add itinerary editor with add, edit, move, and delete"
```

---

### Task 4: Dashboard reporting + documentation

**Files:**
- Modify: `src/pages/Dashboard.tsx`
- Modify: `DEVELOPMENT_STATUS.md`

**Interfaces:**
- Consumes: nothing new (direct queries in page, existing patterns).

- [ ] **Step 1: Dashboard summaries** — extend the existing stats queries: sum `budget` over the user's trips where status != 'cancelled' (select budget column) → "Planned spend" card (৳ formatted, 0 → ৳0); next upcoming trip (`start_date >= today`, order asc, limit 1: title + date, link to `/trip/:id`) → "Next trip" card (fallback 'No upcoming trips'). Keep existing counts and layout; add cards to the same grid.

- [ ] **Step 2: Update `DEVELOPMENT_STATUS.md`** — mark Phase 18 shipped (edit/reschedule, itinerary editor, dashboard spend/next-trip); test count (83 + new trips tests) in both places; current-phase line.

- [ ] **Step 3: Verify and commit**

Run: `npm run lint && npm test && npm run build`
Expected: all PASS.

```bash
git add src/pages/Dashboard.tsx DEVELOPMENT_STATUS.md
git commit -m "Add dashboard spend and next-trip summaries, document trip editing"
```

---

## Self-Review notes

- **Spec coverage:** trip edit + reschedule (Task 2), itinerary CRUD + reorder (Task 3), dashboard spend/next-trip (Task 4), docs (Task 4). All spec items covered.
- **Type consistency:** `updateTrip`, `createItineraryItem`, `updateItineraryItem`, `deleteItineraryItem`, `moveItineraryItem`, `validateTripPatch`, `validateItineraryInput`, `neighborSwap` identical across tasks.
- **Review Focus:** date/traveller/cost/status validation + boundary no-op pinned by Task 1 tests; destination-change caveat is Task 2 UI copy + manual check.
- **Proportion:** plan pins signatures, fixtures, and file paths — not JSX bodies.
