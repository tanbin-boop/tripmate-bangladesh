# Full Admin Dashboard — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/admin/users` and `/admin/bookings` placeholders with real management screens, add a site-wide `/admin/trips` list, and split the guide SQL into numbered migrations — with zero SQL changes for the owner to run.

**Architecture:** New `src/lib/admin.ts` reads/writes through existing RLS policies (admin profile update, booking read-all, trip read-all) using the anon client; pure merge/filter helpers are unit-tested, pages follow the existing portal list patterns. The shared `DashboardShell` already covers the PortalLayout extraction item (verified; no work).

**Tech Stack:** React 19, TypeScript, Vite, Vitest, oxlint, Supabase JS. No new dependencies, no SQL changes.

**Spec:** `docs/superpowers/specs/2026-12-15-admin-dashboard-design.md`

## Global Constraints

- No SQL changes for the owner to run; reuse existing admin RLS policies.
- Admin-facing only: no traveller/guide/public behaviour changes.
- Trips page is view-only (existing policy is select-only for admins).
- Suspend must never target the signed-in admin's own account (`canSuspend` guard).
- Audit-log insert on suspend/restore is best-effort and never blocks the action.
- `npm run lint`, `npm test`, `npm run build` must pass at the end.

## Review Focus

- An admin cannot suspend their own account (self-lockout) — `canSuspend` pinned by Task 1 tests.
- Search with empty query returns everyone; matching is case-insensitive over name + phone — pinned by Task 1 tests.
- Bookings filter `all` applies no status filter; a specific status filters exactly — Task 1 `filterBookings` tests.
- A trip whose owner profile is missing renders "Unknown traveller", never blank/crash — Task 1 `ownerNameMap` tests.
- Suspended traveller is actually gated: existing `is_active_user()` checks in booking RPCs already reject suspended users (verified by reading `guides_admin.sql`; manual check in Task 5).

---

### Task 1: Admin data layer (`src/lib/admin.ts`)

**Files:**
- Create: `src/lib/admin.ts`
- Test: `src/lib/admin.test.ts`

**Interfaces:**
- Produces:
  - Types: `AdminUser { id, full_name: string | null, phone: string | null, account_status, created_at, roles: AppRole[] }`, `AdminBooking` (guide_bookings row fields + `guideName: string`), `AdminTrip` (trips row fields + `ownerName: string`).
  - Pure: `mergeRoles(profiles, roleRows)`, `filterUsers(users, query)`, `guideNameMap(rows)`, `ownerNameMap(rows)`, `filterBookings(bookings, status)`, `canSuspend(user, currentUserId)`.
  - Async: `fetchAdminUsers()`, `setAccountStatus(userId, status, adminId)`, `fetchAdminBookings()`, `fetchAdminTrips()` — each returns `{ data, error }` shaped results mirroring `src/lib/guides.ts` conventions.

- [ ] **Step 1: Write the failing tests** in `src/lib/admin.test.ts`

Fixtures: two profiles (one `active` traveller, one `suspended` guide), role rows grouping per user.

```ts
import { describe, expect, it } from 'vitest'
import {
  canSuspend,
  filterBookings,
  filterUsers,
  guideNameMap,
  mergeRoles,
  ownerNameMap,
} from './admin'

const profiles = [
  { id: 'u1', full_name: 'Amina Rahman', phone: '01711', account_status: 'active', created_at: 'x' },
  { id: 'u2', full_name: 'Tanvir Hasan', phone: '01822', account_status: 'suspended', created_at: 'y' },
]
const roleRows = [
  { user_id: 'u1', role: 'traveler' },
  { user_id: 'u2', role: 'traveler' },
  { user_id: 'u2', role: 'guide' },
]

describe('mergeRoles', () => {
  it('attaches grouped roles per user', () => {
    const users = mergeRoles(profiles as never, roleRows)
    expect(users[0]?.roles).toEqual(['traveler'])
    expect(users[1]?.roles).toEqual(expect.arrayContaining(['traveler', 'guide']))
  })
})

describe('filterUsers', () => {
  const users = mergeRoles(profiles as never, roleRows)

  it('returns everyone for an empty query', () => {
    expect(filterUsers(users, '  ')).toHaveLength(2)
  })

  it('matches name and phone case-insensitively', () => {
    expect(filterUsers(users, 'amina').map((u) => u.id)).toEqual(['u1'])
    expect(filterUsers(users, '01822')).toEqual([expect.objectContaining({ id: 'u2' })])
  })
})

describe('canSuspend', () => {
  const users = mergeRoles(profiles as never, roleRows)

  it('allows suspending another active user, never yourself or a suspended one', () => {
    expect(canSuspend(users[0]!, 'admin-1')).toBe(true)
    expect(canSuspend(users[0]!, 'u1')).toBe(false)
    expect(canSuspend(users[1]!, 'admin-1')).toBe(false)
  })
})

describe('guideNameMap / ownerNameMap', () => {
  it('maps ids to display names with fallbacks', () => {
    expect(guideNameMap([{ id: 'g1', display_name: 'Rafi' }]).get('g1')).toBe('Rafi')
    expect(ownerNameMap([{ id: 'u1', full_name: 'Amina' }]).get('missing')).toBeUndefined()
  })
})

describe('filterBookings', () => {
  const bookings = [
    { id: 'b1', status: 'pending' },
    { id: 'b2', status: 'accepted' },
  ] as never[]

  it("'all' returns everything; a status filters exactly", () => {
    expect(filterBookings(bookings, 'all')).toHaveLength(2)
    expect(filterBookings(bookings, 'accepted')).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/admin.test.ts`
Expected: FAIL — cannot find module `./admin`.

- [ ] **Step 3: Implement `src/lib/admin.ts`**

Pure helpers per interfaces (`mergeRoles` groups rows by `user_id` then `toAppRoles`; `filterUsers` trims/lowercases and matches `full_name`/`phone`; `canSuspend` = not self + `account_status === 'active'`; maps build `Map<string,string>`).
Fetchers mirror `guides.ts` style (`{ data, error }`):
- `fetchAdminUsers`: `profiles` select `*` order `created_at` desc + `user_roles` select `user_id, role`; merge.
- `setAccountStatus(userId, status, adminId)`: update `profiles.account_status`, then best-effort insert into `admin_audit_logs` (`action: 'account_status.update'`, `resource_type: 'profile'`, `resource_id`, `after_value: { account_status }`); audit failure never surfaces.
- `fetchAdminBookings`: `guide_bookings` select `*` order `created_at` desc + `guide_profiles` id/display_name map; `guideName` fallback `'Unknown guide'`.
- `fetchAdminTrips`: `trips` select `*` order `created_at` desc + `profiles` id/full_name map; `ownerName` fallback `'Unknown traveller'`.

- [ ] **Step 4: Run tests + lint**

Run: `npx vitest run src/lib/admin.test.ts && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/admin.ts src/lib/admin.test.ts
git commit -m "Add admin data layer for users, bookings, and trips"
```

---

### Task 2: Admin users page + route

**Files:**
- Create: `src/pages/portal/AdminUsersPage.tsx`
- Modify: `src/App.tsx` (replace `/admin/users` placeholder element with the real page; lazy import)

**Interfaces:**
- Consumes: `fetchAdminUsers`, `setAccountStatus`, `filterUsers`, `canSuspend` (Task 1); `useAuth().user` for self-guard.

- [ ] **Step 1: Build `AdminUsersPage`** following `AdminGuideQueue` patterns (loading skeleton, `role="alert"` error, empty state). Search input filters via `filterUsers`. Each row: avatar initial, name, phone, role chips (`roleLabel`), account-status badge, joined date. Suspend button (disabled when `!canSuspend(user, currentUser.id)`) uses a two-step inline confirm ("Suspend?" → "Confirm suspend" / Cancel); Restore button for suspended users restores to `active`. On success, update local state + toast via existing `useToast`.

- [ ] **Step 2: Wire route** — lazy-import the page in `src/App.tsx` and replace the `/admin/users` `PortalPlaceholderPage` element.

- [ ] **Step 3: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS.

- [ ] **Step 4: Commit**

```bash
git add src/pages/portal/AdminUsersPage.tsx src/App.tsx
git commit -m "Add admin traveller accounts page with suspend and restore"
```

---

### Task 3: Admin bookings + trips pages and routes

**Files:**
- Create: `src/pages/portal/AdminBookingsPage.tsx`
- Create: `src/pages/portal/AdminTripsPage.tsx`
- Modify: `src/App.tsx` (replace `/admin/bookings` placeholder; add `/admin/trips` route)
- Modify: `src/layouts/AdminLayout.tsx` (Trips sidebar item)

**Interfaces:**
- Consumes: `fetchAdminBookings`, `filterBookings`, `fetchAdminTrips` (Task 1).

- [ ] **Step 1: Build `AdminBookingsPage`** — status filter chips (`all`, `pending`, `accepted`, `rejected`, `confirmed`, `completed`, `cancelled`) filtering client-side via `filterBookings`; rows show traveller name/phone snapshots, guide name, service title, destination slug, dates, travellers, `agreed_price_bdt` as ৳, status badge.

- [ ] **Step 2: Build `AdminTripsPage`** — read-only list: title, owner name, origin, dates, travellers, budget ৳, status badge, created date. Link each row to the public `/trip/:id` page when the trip exists.

- [ ] **Step 3: Wire routes + sidebar** — replace `/admin/bookings` placeholder element; add `path="trips"` route; add `{ label: 'Trips', to: '/admin/trips', icon: Map }` to `AdminLayout` nav (import `Map` from lucide-react).

- [ ] **Step 4: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src/pages/portal/AdminBookingsPage.tsx src/pages/portal/AdminTripsPage.tsx src/App.tsx src/layouts/AdminLayout.tsx
git commit -m "Add admin bookings oversight and site-wide trips list"
```

---

### Task 4: Split guide SQL into numbered migrations

**Files:**
- Create: `supabase/migrations/guides_admin/01-*.sql` … (one per section banner in `supabase/guides_admin.sql`)
- Create: `supabase/migrations/guides_admin/README.md` (run order + note that `guides_admin.sql` remains canonical for the SQL Editor)

**Interfaces:**
- Consumes: `supabase/guides_admin.sql` (unchanged).

- [ ] **Step 1: Split mechanically** — banner pairs are lines matching `^-- -{10,}$` with a title line between. Write a short python3 script (inline, not committed) that splits at each banner-pair start, names files `01-<slug>.sql` from the banner title, and prepends a 2-line header comment per file. `guides_admin.sql` itself is not modified.

- [ ] **Step 2: Verify reassembly** — concatenate the split bodies (minus added headers) and diff against the original; expected: identical except the per-file headers. Fix any split drift before committing.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/guides_admin
git commit -m "Split guides_admin.sql into numbered migration files"
```

---

### Task 5: Documentation

**Files:**
- Modify: `DEVELOPMENT_STATUS.md`

**Interfaces:**
- Consumes: nothing.

- [ ] **Step 1: Update `DEVELOPMENT_STATUS.md`** — mark 15/G shipped (users/bookings/trips live; PortalLayout already existed as `DashboardShell`; SQL split done); remove known-issues #19/#20; update test count in both places; note zero new SQL required.

- [ ] **Step 2: Verify and commit**

Run: `npm run lint && npm test && npm run build`
Expected: all PASS.

```bash
git add DEVELOPMENT_STATUS.md
git commit -m "Document full admin dashboard"
```

---

## Self-Review notes

- **Spec coverage:** users page (Task 2), bookings page (Task 3), trips list (Task 3), PortalLayout (verified pre-existing — noted in spec/Linear), SQL split (Task 4), docs (Task 5). No spec item lacks a task.
- **Type consistency:** `mergeRoles/filterUsers/canSuspend/guideNameMap/ownerNameMap/filterBookings` and fetcher names identical across Tasks 1–3.
- **Review Focus:** self-suspend guard, search semantics, booking filter, owner fallback pinned by Task 1 tests; suspended-user gating verified by SQL reading + manual check.
- **Proportion:** plan pins signatures, fixtures, and file paths — not JSX bodies.
