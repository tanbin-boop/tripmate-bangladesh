# Design: Avatar uploads + password reset (Phase 14.1)

Status: proposed · Date: 2026-12-15 · Size: small change

## Intent and why

Phase 14.1 in `DEVELOPMENT_STATUS.md` flags two gaps that hurt real users:

1. **Avatar is a URL field only** (`src/pages/Profile.tsx:244`). Travellers must host an
   image somewhere else and paste a link — poor UX, and the image depends on an external
   host that can vanish.
2. **No self-service password reset.** `AuthProvider` only exposes `changePassword`
   (`src/context/AuthProvider.tsx:234`), which requires being signed in. A locked-out user
   has no way back in.

Both can be closed **without any paid service and without re-running SQL**, which is the
hard constraint from the project owner ("make sure everything remains free").

## Goals

- Upload a profile photo from the device (JPG/PNG/WebP, ≤ 5 MB), preview it, replace it,
  and remove it. Persist to `profiles.avatar_url` through the existing `updateProfile`.
- Self-service password reset: request a link by email → open the link → set a new
  password → sign in with it.
- Keep everything on free tiers. No new external accounts.

## Non-goals

- Configuring custom SMTP (SendGrid/Resend). Documented as the owner's follow-up; the
  code path works with Supabase's built-in mailer.
- Email change, MFA, or account deletion.
- Server-side image resizing/transformation (a paid Supabase feature). We validate size
  client-side and upload as-is.
- Avatar for `guide_profiles` (that flow already exists in `src/lib/guides.ts`).

## Anti-goals

- Shipping a secret key to the browser, or introducing any paid dependency.
- Breaking the existing "paste an image URL" capability — it stays as a secondary option.

## Constraints

- **Reuse the `guide-photos` bucket.** It is already created by `guides_admin.sql`, and its
  policies scope read/write to each user's own `{uid}/` folder
  (`supabase/guides_admin.sql:805-836`). Any authenticated user may therefore store an
  avatar under `{uid}/avatar-<timestamp>.<ext>` with **no new SQL**.
- `profiles.avatar_url` is writable by its owner: the column guard only locks `role` and
  `account_status` (`guides_admin.sql:161-179`).
- Supabase's **built-in email** is free but rate-limited; on the free tier it often only
  delivers to project-team addresses until custom SMTP is configured. Acceptable for
  verification; documented as a limitation.
- `detectSessionInUrl: true` is already set (`src/lib/supabase.ts`), so a recovery link
  establishes a session and fires `PASSWORD_RECOVERY` automatically.
- Must keep `npm run lint`, `npm test` (44 tests), and `npm run build` green.

## Approaches considered

| Fork | Option | Trade-off | Chosen |
| --- | --- | --- | --- |
| Avatar storage | **A1** reuse `guide-photos` | No SQL re-run; bucket name says "guide" but avatars share it | ✅ |
| | A2 new `avatars` bucket | Cleaner, dedicated policies; requires re-running `guides_admin.sql` | |
| Reset email | **P1** Supabase built-in mailer | Free, zero config; rate-limited / team-only until SMTP | ✅ |
| | P2 require custom SMTP first | Production-grade; needs the owner's provider + DNS before it works | |

Owner picked **A1 + P1**, all free.

## The how

**1. `src/lib/avatar.ts` (new)**
- `validateAvatarFile(file)` — pure: returns an error string or `null` (image type, ≤ 5 MB).
- `uploadAvatar(userId, file)` — mirrors `uploadGuidePhoto` (`src/lib/guides.ts:191`):
  path `${userId}/avatar-${Date.now()}.${ext}`, bucket `guide-photos`, returns
  `{ url, error }`.
- `avatarStoragePath(url)` — pure: extract the object path when the URL points at our
  bucket, else `null` (used to clean up the previous file on replace/remove).

**2. `AuthProvider` + `auth.ts`**
- `requestPasswordReset(email)` → `supabase.auth.resetPasswordForEmail(email, { redirectTo })`
  where `redirectTo = `${import.meta.env.VITE_SITE_URL || window.location.origin}/reset-password``.
- `completePasswordReset(password)` → `supabase.auth.updateUser({ password })`, **without**
  requiring `user` state (the recovery session may not have propagated yet).
- Add both to `AuthContextValue`.

**3. Routes (`src/App.tsx`, public, inside `SiteLayout`)**
- `/forgot-password` → `ForgotPassword` page.
- `/reset-password` → `ResetPassword` page.

**4. Login form (`src/components/auth/AuthForm.tsx`)**
- When `isLogin && !compact`, add a "Forgot password?" link to `/forgot-password`.

**5. Profile (`src/pages/Profile.tsx`)**
- Replace the URL-only control with: avatar preview (image or initial), **Upload photo**
  file button (validate → upload → `updateProfile({ avatar_url })` → best-effort delete of
  the old file), **Remove photo** button, and keep the URL field as a secondary
  "or paste an image link".

**6. New pages**
- `ForgotPassword`: email form → sends reset → generic success message (never reveals
  whether the address exists).
- `ResetPassword`: new + confirm password → `completePasswordReset`; if there is no recovery
  session, show a clear "request a new link" message. Noindex via `usePageMeta`.

**7. Docs**
- Update `DEVELOPMENT_STATUS.md`: mark 14.1 avatar upload + password-reset code complete;
  add the SMTP caveat and the dashboard step (allow `<siteUrl>/reset-password` in Supabase
  **Authentication → URL Configuration**).

## What's left to the builder

- Exact copy and styling to match existing design tokens (`btn`, `field-*`, toast).
- Best-effort deletion of the previous avatar on replace/remove.
- Error-message wording for upload/reset failures.

## Verification

- `npm run lint`, `npm test` (existing 44 + new avatar-helper tests), `npm run build`.
- Manual: upload a photo → reload shows it; replace → old file removed; remove → initial
  returns. Request a reset → receive link (built-in mailer) → open `/reset-password` → set a
  new password → log in with it. Confirm `/forgot-password` and `/reset-password` render
  without a session.
