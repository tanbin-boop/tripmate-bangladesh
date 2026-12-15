# Design: Full admin dashboard (Phase 15/G)

Status: approved · Date: 2026-12-15 · Size: medium change

## Intent and why

Phase 15/G in `DEVELOPMENT_STATUS.md` replaces the placeholder admin pages with real
management screens: traveller accounts (search + suspend/restore), all guide bookings,
and a site-wide trips list. The guide-application review queue already exists and stays.

## Goals

- `/admin/users`: searchable list of traveller profiles (name, phone, role, account
  status, joined date) with **Suspend / Restore** actions.
- `/admin/bookings`: every guide booking site-wide, filterable by status, with traveller,
  guide, service, dates, travellers, and BDT price visible.
- `/admin/trips`: read-only site-wide trip list (owner, destination, dates, budget, status).
- Split `supabase/guides_admin.sql` into numbered migration files under
  `supabase/migrations/` (mechanical split; the canonical file stays untouched so the
  owner's SQL-Editor workflow is unchanged).

## Non-goals

- Content management and reports/moderation pages — those stay placeholders (Phase 16/H).
- Admin trip/booking editing or deletion (bookings stay guide/traveller-managed; admin
  views only). Trips have a select-only admin policy, so the trips page is view-only.
- Email addresses in the users list: `profiles` has no email column and `auth.users` is
  not readable from the browser client. Search is by name/phone.
- Login blocking for suspended accounts beyond the existing `is_active_user()` gating in
  booking RPCs.

## Anti-goals

- New SQL migrations requiring the owner to re-run anything.
- Any change to traveller- or guide-facing behaviour.

## Constraints

- Reuse existing RLS: "Admins update profiles" (suspend via `account_status`),
  "Admins manage guide bookings" (read-all), "Admins view all trips" (read-all).
  The `protect_profile_columns` trigger already permits admin status changes.
- Shared `PortalLayout` already exists as `DashboardShell`
  (`src/layouts/DashboardShell.tsx`, used by both portal layouts) — verified during
  recon; the status doc's known-issue #19 is stale and this sub-item needs no work.
- Must keep `npm run lint`, `npm test`, and `npm run build` green.

## Approaches considered

| Fork | Option | Trade-off | Chosen |
| --- | --- | --- | --- |
| Data access | **Existing tables + RLS via anon client** | Zero SQL change; emails unavailable | ✅ |
| | New admin RPCs / views | Cleaner joins; needs SQL re-run by owner | |
| Trips oversight | **View-only list** | Matches existing select-only policy | ✅ |
| | Admin delete trips | Needs new policy + SQL re-run | |

## The how

1. **`src/lib/admin.ts`** — admin data layer:
   - `fetchAdminUsers()`: profiles + `user_roles` merged by user id (pure `mergeRoles` helper, tested).
   - `setAccountStatus(userId, status)`: update `profiles.account_status`; write an
     `admin_audit_logs` row (table + policies exist).
   - `fetchAdminBookings(status?)`: `guide_bookings` rows + guide display names merged
     from `guide_profiles` (pure `guideNameMap` helper, tested).
   - `fetchAdminTrips()`: trips + owner names merged from `profiles` (pure `ownerNameMap`, tested).
   - Search/filter helpers pure and tested (`filterUsersByQuery`).
2. **Pages** — `AdminUsersPage` (search input, status badges, suspend/restore buttons with
   confirm), `AdminBookingsPage` (status filter chips, table/cards), `AdminTripsPage`
   (read-only list). Reuse portal page patterns from `AdminGuideQueue` (loading/error/empty).
3. **Routes** — replace the `/admin/users` and `/admin/bookings` placeholders in
   `src/App.tsx`; add `/admin/trips` + sidebar item in `AdminLayout`.
4. **`supabase/migrations/`** — mechanically split `guides_admin.sql` at its section
   banners into numbered files; verify concatenation matches the original.
5. **Docs** — `DEVELOPMENT_STATUS.md`: mark 15/G shipped, retire known-issues #19/#20.

## What's left to the builder

- Visual layout (match existing portal tables/cards), exact empty/error copy.
- Whether the audit-log insert is best-effort (must never block the suspend action).

## Verification

- `npm run lint`, `npm test` (admin helper tests), `npm run build`.
- Manual (owner, as admin): search a user by name → suspend → status shows Suspended →
  try booking as that user (blocked) → restore. Open bookings → filter by Accepted. Open
  trips → list loads. Public site unchanged.
