# Staging environment runbook

Separate from production: own Supabase project, own Cloudflare Worker, own Groq key.
Nothing here copies production user data. Secrets never enter git — the owner pastes
them into dashboards only.

## Order matters (SQL) ⚠️

Apply in this exact order, and **never re-run `setup.sql` alone afterwards** —
it redefines `is_admin()` back to the legacy `profiles.role` check (audit finding F1,
proven in the local harness). If anything looks wrong, re-run `guides_admin.sql` last:

1. `supabase/setup.sql`
2. `supabase/guides_admin.sql`
3. Create the staging admin user: Supabase → Authentication → Users → Add user
   (use a staging-only email you control)
4. `supabase/admin_setup.sql` — **edit the `admin_email` line first** to your staging admin email
5. `supabase/assistant.sql`
6. `supabase/prices.sql` — structured price database (real-price system Phase 1);
   seeds clearly-labelled sample fixtures from destination base prices. Safe to re-run.

## Supabase (staging project)

1. Create a new free project, e.g. `tripmate-staging`.
2. SQL Editor → run the five files above, in order.
3. Authentication → URL Configuration:
   - **Site URL:** `https://tripmate-bangladesh-staging.<your-subdomain>.workers.dev`
     (the staging Worker URL from the Cloudflare step below — create the Worker first
     or use its `*.workers.dev` URL once known)
   - **Redirect URLs:** add `<staging-url>/reset-password`
4. Authentication → Providers → Email:
   - **Confirm email: OFF** for staging (parity with production today; the app code
     already handles ON — `needsConfirmation` notice in the signup form — so flipping
     it later needs no code change).
5. Storage buckets (`guide-photos`, `guide-documents`) are created by
   `guides_admin.sql` — nothing to do manually.
6. Copy the project URL + anon key for the next steps. Never use the service_role key
   in frontend or Worker config (the Worker uses the anon key; RLS does the enforcing).

Password-reset emails in staging: with the built-in mailer, free-tier delivery may
only reach project-team addresses. Either test reset with your own team email, or
configure the same free SMTP you plan for production (Resend/SendGrid/Brevo) under
Authentication → SMTP Settings.

## Cloudflare Worker (staging)

1. Create a Worker named `tripmate-bangladesh-staging` (Workers & Pages → Create →
   Connect to Git, same repo/branch, **or** deploy locally:
   `npx wrangler deploy -c wrangler.staging.jsonc` after filling `SUPABASE_URL`).
2. Build variables (Settings → Build):
   - `VITE_SUPABASE_URL` = staging Supabase URL
   - `VITE_SUPABASE_ANON_KEY` = staging anon key
   - `VITE_SITE_URL` = staging Worker URL
3. Runtime secrets/vars (Settings → Variables and Secrets):
   - Secret `GROQ_API_KEY` = your Groq key (make a separate staging key to isolate quota)
   - Secret `SUPABASE_ANON_KEY` = staging anon key
   - Var `SUPABASE_URL` = staging Supabase URL
   - Optional var `GROQ_MODEL` (default `openai/gpt-oss-120b`)
4. Deploy, then smoke-check: `/` loads, an unknown path returns the app (SPA
   fallback), and `POST /api/assistant` without a token returns 401.

## Groq (staging)

console.groq.com → API Keys → create `tripmate-staging` key. Free tier limits apply
per key/account, so a separate staging key keeps production quota untouched.

## Local SQL staging (already available, no accounts needed)

`docs/staging/harness.mjs` runs the real SQL files on an embedded local Postgres
(with minimal `auth`/`storage` schema stubs) and asserts 37 migration, lifecycle,
RLS, quota, and restore checks. It does **not** exercise GoTrue/PostgREST HTTP or
the React UI — for those, use the cloud staging above.

```bash
mkdir /tmp/tripmate-staging-run && cp docs/staging/harness.mjs /tmp/tripmate-staging-run/
# in that dir: npm i embedded-postgres pg   (then)   node harness.mjs
```

## Phase 3 checklist (run once cloud staging exists)

With separate traveller/guide/admin accounts on staging, expect:

1. Traveller registers/logs in; session survives reload; logout works.
2. Guide applies (profile + photos + document upload); guide role unlocks `/guide`.
3. Admin approves at `/admin/guides`; guide becomes publicly listed.
4. Guide creates a service; traveller creates a trip.
5. Traveller sends booking request with a saved trip attached; price is
   server-computed (check the BDT total on both sides).
6. Guide accepts; trip budget gains a `Guide: …` line with the agreed price.
7. Overlapping request for the same dates cannot be accepted (friendly error).
8. Guide completes; traveller reviews once — second review is blocked.
9. Invalid transitions all fail politely: traveller accepting own booking,
   double-accept, cancelling a completed booking, reviewing before completion.
10. Traveller cancels an accepted booking; its budget line disappears.
11. Password reset email arrives; link lands on `/reset-password` and works.
12. AI assistant: valid request returns a plan; 21st request in a day returns the
    friendly limit message; logged-out request returns 401.

## Teardown

Pause or delete the staging Supabase project and Worker when done; delete the staging
Groq key. Production is unaffected — completely separate projects/keys.
