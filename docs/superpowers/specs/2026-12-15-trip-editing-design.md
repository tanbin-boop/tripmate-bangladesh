# Design: Trip editing & itinerary editor (Phase 18)

Status: approved · Date: 2026-12-15 · Size: medium change

## Intent and why

Phase 18 in `DEVELOPMENT_STATUS.md` ends the "delete + re-save" workaround: owners can
edit a saved trip (reschedule, retitle, change status/destination) and edit its
day-by-day itinerary in place, plus see small money/next-trip summaries on the dashboard.

## Goals

- **Edit trip:** inline edit panel on TripDetails (title, destination, origin, dates,
  travellers, status, notes) saving through owner-scoped updates.
- **Itinerary editor:** per-item edit (title, time, location, cost, notes), add item,
  remove item, move up/down within its day.
- **Dashboard reporting:** total planned spend (non-cancelled trips) and next upcoming
  trip on the dashboard.

## Non-goals

- Changing the 4-line budget breakdown or itinerary-cost → budget sync (budget lines
  stay estimates; the guide line stays server-synced).
- Moving linked guide bookings when trip dates change (bookings keep their own dates).
- Drag-and-drop reordering (buttons only), multi-day calendar views, trip templates.

## Anti-goals

- New SQL the owner must run: owner update/delete policies already exist for `trips`
  and `itinerary_items` (`supabase/setup.sql`).
- Editing anyone else's trip (all writes scoped by `id + user_id`).

## Constraints

- Destination change updates `destination_id` only; itinerary items stay as-is (UI says so).
- Status values: `draft | planned | completed | cancelled`; dates must be ordered;
  travellers ≥ 1; item cost ≥ 0 (validated in the data layer, tested pure helpers).
- Must keep `npm run lint`, `npm test`, `npm run build` green.

## Approaches considered

| Fork | Option | Trade-off | Chosen |
| --- | --- | --- | --- |
| Edit UX | **Inline panel on TripDetails** | No new route; context preserved | ✅ |
| | Separate `/trip/:id/edit` page | Cleaner URL; more plumbing | |
| Reorder | **Up/down buttons swapping sort_order** | Simple, accessible, no drag lib | ✅ |
| | Drag-and-drop library | New dep, touch quirks | |

## The how

1. **`src/lib/trips.ts` additions** — `updateTrip(userId, tripId, patch)`,
   `createItineraryItem`, `updateItineraryItem`, `deleteItineraryItem`,
   `moveItineraryItem(userId, tripId, itemId, direction)` (fetch day siblings, swap
   `sort_order` with neighbour). Pure helpers: `validateTripPatch`,
   `validateItineraryInput`, `neighborSwap` (tested).
2. **TripDetails edit panel** — "Edit trip" button in header actions; panel with
   destination select (from `useDestinations`), origins select, date inputs, travellers,
   status select, notes. Save → `updateTrip` → page reloads trip state; errors inline.
3. **Itinerary editor** — each item row gains Edit / Delete / ↑↓ buttons; inline edit
   form per item; "Add activity" form at the list end (day number, title, time,
   location, cost, notes). Local state updates on success; toasts via existing provider.
4. **Dashboard** — extend the stats query: `totalPlannedSpend` (sum of `budget` where
   status != cancelled) and next upcoming trip (nearest future `start_date`); render as
   two additional stat cards.
5. **Docs** — status doc: Phase 18 shipped; test count updated.

## What's left to the builder

- Exact panel layout/copy matching existing trip-page patterns; empty-itinerary state
  copy (replace the "editor arrives in a later phase" placeholder).
- Whether move buttons disable at day boundaries (yes — first/last item).

## Verification

- `npm run lint`, `npm test` (trip/itinerary helper tests), `npm run build`.
- Manual (owner): edit dates + title → save → detail/dashboard reflect; add/move/edit/
  delete an itinerary item; dashboard shows spend + next trip. Screenshots by builder
  are limited to logged-out views (edit UI needs login) — owner confirms in browser.
