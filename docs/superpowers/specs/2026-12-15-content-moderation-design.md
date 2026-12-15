# Design: Content management, reports & moderation (Phase 16/H)

Status: approved · Date: 2026-12-15 · Size: medium change

## Intent and why

Phase 16/H in `DEVELOPMENT_STATUS.md` replaces the last two admin placeholders
(`/admin/content`, `/admin/reports`) with working tools, adds a read-only activity log,
and — per owner request — lets travellers report a guide from the public profile so
admins can act against abusive guides.

## Goals

- **Destinations without code:** admin can add/edit/delete destinations (name, slug,
  category, description, location, image, best time, starting prices, highlights,
  featured flag). Changes appear on the public site immediately.
- **Review moderation:** admin list of all guide reviews with Hide / Restore / Remove.
  Hidden/removed reviews disappear from public guide profiles (the public query already
  filters `status = 'published'`).
- **Traveller reports on guides:** a signed-in traveller can report a guide profile with
  a reason (unsafe behaviour, misleading listing, harassment, overcharging, no-show,
  other) plus details. Signed-out visitors get the auth modal. Self-reports are hidden.
- **Admin report handling:** inbox with reporter/guide names, status workflow
  (Open → Reviewing → Resolved/Dismissed) with resolution notes, plus guide actions:
  **Suspend guide account** (existing `account_status`, blocks new bookings) and
  **Hide guide profile** (`is_hidden`, removes from directory), both reversible.

- **Activity log:** read-only `/admin/activity` list of `admin_audit_logs`.

## Non-goals

- Report filing against users/bookings/reviews/listings from the UI (table supports them;
  this phase wires guides only, per owner request).
- Reporter notifications (in-app notification on resolution) — reports inbox only.
- Full suspension lockout (login/respond gating) — same known limit as Phase 15/G.
- Package promotion tooling beyond destinations + reviews.

## Anti-goals

- New SQL the owner must run: all needed policies already exist
  ("Users create own reports", "Admins manage reports/reviews/destinations",
  "Admins view audit logs").
- Any change to traveller/guide flows beyond the added Report control.

## Constraints

- Reports insert: `target_type='guide'`, `target_id` = guide profile id,
  `reporter_id = auth.uid()`, `status='open'` (matches existing RLS).
- Guide actions write audit rows best-effort (same pattern as Phase 15/G).
- Must keep `npm run lint`, `npm test`, and `npm run build` green.

## Approaches considered

| Fork | Option | Trade-off | Chosen |
| --- | --- | --- | --- |
| Report reasons | **Fixed reason codes + details** | Filterable, structured inbox | ✅ |
| | Free-text only | Simpler form; messy triage | |
| Guide actions | **Suspend account + hide profile** | Reversible, uses existing flags | ✅ |
| | Delete guide profile | Destructive, breaks booking history | |

## The how

1. **`src/lib/reports.ts`** — `submitGuideReport(guideId, reason, details)`,
   `fetchAdminReports()` (joins reporter names from `profiles`, guide names + `user_id`
   from `guide_profiles`), `updateReportStatus(id, status, notes, adminId)`,
   `setGuideHidden(guideId, hidden, adminId)`; pure helpers `reportReasonLabel`,
   `filterReportsByStatus` (tested). Guide suspend reuses `setAccountStatus` from
   `src/lib/admin.ts` plus audit.
2. **`src/lib/content.ts`** — destination CRUD (`fetchAdminDestinations`,
   `createDestination`, `updateDestination`, `deleteDestination`) and review moderation
   (`fetchAdminReviews`, `setReviewStatus`); pure helper `slugify` + form validation
   (tested).
3. **GuideDetails** — subtle "Report guide" button near the booking CTA; signed-out →
   `openAuth('signup')`; hidden when viewing own profile. Inline expandable panel:
   reason `<select>`, details `<textarea>`, submit with success toast.
4. **AdminReportsPage** — status filter chips, report cards (reporter, guide, reason
   label, details, dates), status buttons + resolution note input, guide action buttons
   (Suspend account / Restore account, Hide profile / Unhide) with two-step confirms.
5. **AdminContentPage** — destinations table with Add/Edit form (dialog-less inline form
   section) + delete with confirm; reviews moderation list below with status actions.
6. **AdminActivityPage** — audit log list (admin name, action, resource, time).
7. **Routes/sidebar** — replace `/admin/content` + `/admin/reports` placeholders; add
   `/admin/activity` + sidebar item.

## What's left to the builder

- Visual layout matching portal patterns; exact copy for reasons/empty states.
- Destination form field grouping and highlights input (comma-separated).

## Verification

- `npm run lint`, `npm test` (reports/content helper tests), `npm run build`.
- Manual (owner): as traveller, report a guide with a reason → appears in admin Reports;
  admin moves it to Reviewing with a note, then Suspends the guide account (new bookings
  blocked) and Hides the profile (gone from `/guides`), then reverses both. Edit a
  destination price → public page updates. Hide a review → gone from guide profile.
  Activity log shows the actions.
