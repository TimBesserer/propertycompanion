# Security checklist

Last reviewed: **2 August 2026** (offline build — no Supabase project, Stripe keys, Resend key or
Twilio number existed at review time).

Legend: **PASS** verified in this environment · **PENDING** needs a live service, with the exact
command to run · **N/A** not applicable yet.

---

## 1. Row Level Security

RLS is enabled on every table in `public`. Policies live in
`supabase/migrations/20260801000100_rls.sql` and the later per-feature migrations.

| Table | anon | client (owner) | client (other) | family (linked) | staff |
|---|---|---|---|---|---|
| profiles | no grant | own row (r/w contact only) | — | own row | all |
| properties | no grant | own | — | linked only | all |
| memberships | no grant | own | — | **none** | all |
| visits | no grant | own | — | linked only | all |
| visit_photos | no grant | own | — | linked only | all |
| family_links | no grant | own (invite/revoke) | — | rows naming them | all |
| invoices | no grant | own | — | **none** | all |
| add_on_jobs | no grant | own | — | **none** | all |
| cancel_requests | no grant | own (insert/select) | — | **none** | all |
| leads | **no grant at all** | none | none | none | all |
| settings / notifications / inbound_messages / stripe_refs / stripe_events | no grant | none | none | none | read (staff) |

**Design notes**

- Policy helpers (`is_staff`, `my_profile_id`, `my_role`, `owns_property`, `family_has_property`,
  `can_view_visit`) are `SECURITY DEFINER`, so a policy on `profiles` can read `profiles` without
  recursing through its own policy.
- A client may update their own profile but **not** their `role`: the `WITH CHECK` pins
  `role = my_role()`.
- `revoke all on all tables in schema public from anon` is the backstop; every later migration also
  revokes explicitly on its new table.

**Status: PENDING** live verification — run the matrix in `MANUAL-CHECKS.md` #4 with an anon-key
client for anon / client A / client B / family / staff and paste the results here.

## 2. Photo privacy

- Bucket `visit-photos` is created with `public = false` and has **no `storage.objects` policies at
  all**, so neither `anon` nor `authenticated` can read an object directly.
- Every read goes through `lib/photos.ts`: an RLS-checked select on `visit_photos` through the
  **user-scoped** client first, then 1-hour signed URLs minted with the service role. A viewer who
  fails RLS gets an empty list and nothing is signed.
- No storage path is ever rendered to the client.
- Emails never attach or hotlink a photo; they link to the portal.
- `npm run audit:invariants` fails the build if `getPublicUrl(` appears anywhere. **PASS.**

**PENDING:** confirm a copied signed URL is dead after an hour (MANUAL-CHECKS #9.11).

## 3. Service-role key confinement

- Read in `src/lib/supabase/admin.ts` and in `scripts/` only. Enforced mechanically by
  `npm run audit:invariants`. **PASS.**
- `admin.ts` and every module that imports it begin with `import 'server-only'`.
- Playwright asserts no client bundle contains `SUPABASE_SERVICE_ROLE_KEY`, `sk_test_`/`sk_live_`,
  `re_…` or `whsec_`. **PASS** (`no secret leaks into the client bundle`, desktop + mobile).

## 4. Server actions

- Every admin action calls `assertStaff()` (throws) or the page calls `requireStaff()` (redirects);
  both re-read the role server-side rather than trusting the session shape.
- Portal actions call `requireProfile()` and re-check `isFamily()` before any write.
- Helpers that should not be callable from a browser (`sendReceipt`, `notifyStaffPlain`,
  `getEtransferEmail`) live **outside** the `'use server'` module in `lib/billing/receipts.ts` —
  every export of an actions file is a public endpoint.
- All input is parsed with Zod at the boundary before it reaches the database.

## 5. Webhooks

| | Stripe | Twilio |
|---|---|---|
| Signature verified | `constructEvent` with `STRIPE_WEBHOOK_SECRET` | `twilio.validateRequest` with the auth token |
| Missing secret | 500, refuses to process | 500, refuses to process |
| Idempotent | `stripe_events` primary key on event id | unique index on `inbound_messages.provider_id` |
| Retry-safe | a failed handler deletes its event row before returning 500 | insert is unique-keyed |
| Validation URL | — | `NEXT_PUBLIC_SITE_URL`, not `request.url` (a proxy can rewrite the host) |

**PENDING:** replay an event from the Stripe CLI and confirm the second delivery is a no-op
(MANUAL-CHECKS #10.5), and confirm a bad Twilio signature gets 403 (#12.7).

## 6. Public form abuse

- `leads` has no anon grant; the public insert goes through a server action on the service role
  **after** Zod validation.
- Honeypot field (`company`) on both public forms; a filled honeypot returns success and writes
  nothing.
- In-memory sliding-window rate limit, 5 submissions per 10 minutes per IP, on both forms.
- **No CAPTCHA, deliberately** — a puzzle that stops a bot also stops an 80-year-old.

## 7. Auth

- Magic link only. No passwords are stored, transmitted or resettable.
- `/auth/callback` sanitises `next` through `safeNextPath`, which rejects `//host`,
  `https://host`, backslash tricks and any non-`/` prefix. Unit-tested. **PASS.**
- Middleware refreshes the session and gates `/portal` and `/admin`, but it is a convenience —
  every page and action re-checks server-side.
- An expired or reused link lands on a warm page with the phone number, not a stack trace.

## 8. Headers

Set on every response in `next.config.mjs`, asserted by Playwright. **PASS.**

| Header | Value |
|---|---|
| Content-Security-Policy | `default-src 'self'`; `frame-ancestors 'none'`; `object-src 'none'`; `form-action` self + Stripe hosted pages; `img-src` self + data/blob + the Supabase host; `connect-src` self + Supabase + Stripe |
| Strict-Transport-Security | `max-age=63072000; includeSubDomains; preload` |
| X-Frame-Options | `DENY` |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | camera self (photo upload), microphone/geolocation off |

**Two accepted deviations, both deliberate:**

1. `script-src` allows `'unsafe-inline'` and `'unsafe-eval'`. A nonce policy requires middleware to
   stamp every response, which forces dynamic rendering and would cost the marketing site its static
   generation — a stated non-negotiable. Revisit if Next ships static-friendly nonces.
2. `upgrade-insecure-requests` is emitted **only when `NEXT_PUBLIC_SITE_URL` is https**. WebKit
   applies it to `127.0.0.1` too, which upgrades our own script chunks, fails the TLS handshake and
   leaves Safari with an unhydrated page — found by running the suite against WebKit. HSTS already
   forces HTTPS in production.

## 9. Dependencies

Minimal by policy: Next, React, Supabase, Stripe, Resend + react-email, Twilio, Zod, sharp. No UI
library, no CSS-in-JS, no date library, no state manager. Run `npm audit` before each deploy.

---

## Open items before the first real member

1. Run the full RLS matrix live and record it here (§1).
2. Replay a Stripe webhook and confirm the no-op (§5).
3. Confirm signed-URL expiry (§2).
4. Replace the placeholder phone number — `npm run audit:invariants` warns until you do.
5. Verify the Resend domain (SPF/DKIM). The product **is** an email arriving; spam-foldering it is a
   product failure, not an ops detail.
