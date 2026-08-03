# Prompt 02 — Database schema, RLS, and auth

Build the full Supabase schema and authentication. The data model in CLAUDE.md is the spec; this prompt adds detail.

## Migrations (`supabase/migrations/`)

One migration for the core schema. Tables (all with `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` + trigger):

1. **profiles** — `user_id uuid references auth.users unique`, `role text check in ('client','family','staff') default 'client'`, `full_name`, `phone`, `email`, `contact_pref text check in ('text','email','phone') default 'text'`. Auto-created by trigger on auth.users insert.
2. **properties** — `owner_id → profiles`, `address`, `city`, `area text check in ('soo','st_joseph')`, `type text check in ('home','cottage')`, `size_band text check in ('standard','large','estate') default 'standard'` (set at quote; drives the flat pricing adder), `driveway_notes`, `lawn_notes`, `access_notes`, `route_order int` (position on the plow route).
3. **memberships** — `property_id`, `tier text check in ('seasons','seasons_plus','cottage_watch')`, `monthly_price_cents int`, `status text check in ('pending','active','paused','cancelled') default 'pending'`, `billing_method text check in ('card','etransfer')`, `stripe_customer_id`, `stripe_subscription_id`, `started_on date`, `ended_on date`, `is_founding boolean default true`.
4. **dispatch_events** — `event_date date`, `trigger_note text` ("7 cm overnight"), `status text check in ('planned','in_progress','done')`.
5. **visits** — `property_id`, `dispatch_event_id nullable`, `visit_type text check in ('mow','fertilize','leaf_cleanup','eavestrough','snow','cottage_check','handyman','junk','christmas_lights','other')`, `status text check in ('scheduled','dispatched','in_progress','done','skipped') default 'scheduled'`, `scheduled_for timestamptz`, `completed_at timestamptz`, `tech_notes text`, `client_visible_note text`.
6. **visit_photos** — `visit_id`, `storage_path`, `caption`, `sort_order int`, `kind text check in ('before','after','general') default 'general'`.
7. **family_links** — `client_id → profiles`, `family_id → profiles nullable` (null until invite accepted), `property_id`, `invite_email text`, `status text check in ('invited','active','revoked') default 'invited'`, unique (family_id, property_id).
8. **leads** — `name`, `phone`, `email`, `address`, `service_interest text`, `heard_from text`, `notes text`, `status text check in ('new','contacted','quoted','won','lost') default 'new'`.
9. **invoices** — `membership_id nullable`, `property_id`, `period_label text` ("November 2026"), `amount_cents int`, `status text check in ('draft','sent','paid','void') default 'draft'`, `method text check in ('card','etransfer')`, `stripe_invoice_id`, `paid_at timestamptz`, `line_items jsonb`.
10. **add_on_jobs** — `property_id`, `job_type text check in ('handyman','junk','christmas_lights','gutter_guards','other')`, `description`, `hours numeric`, `amount_cents int`, `status text check in ('requested','scheduled','done','invoiced')`, `visit_id nullable`.

Indexes on every FK and on `visits(property_id, completed_at desc)`, `leads(status)`.

## RLS (enable on every table; second migration)

- Helper: `is_staff()` security-definer function checking profiles.role.
- Staff: full access on everything.
- Clients: SELECT own profile (and UPDATE contact fields), own properties, own memberships, visits/visit_photos/invoices/add_on_jobs for owned properties, own family_links (+ INSERT/UPDATE to invite/revoke).
- Family: SELECT profile self, properties/visits/visit_photos where an **active** family_link exists for them. **No access to invoices, memberships, or add_on_jobs.**
- leads: no public grants at all — inserts go through a server route using the service role after Zod validation; SELECT/UPDATE staff only.
- Storage: private bucket `visit-photos`; no public policies; all reads via server-generated signed URLs (1-hour expiry) after an ownership check.

## Auth

- **Magic link only** (email OTP). `/login`: one email field, large type, "We'll email you a sign-in link. No password to remember." + PhoneLink fallback. Handle the callback route; sensible error states that include the phone number.
- Middleware: `/portal/*` requires session; `/admin/*` requires session + `role = 'staff'` (checked server-side, not middleware-only). Non-staff hitting /admin → redirect to /portal.
- Post-login routing by role: staff → /admin, client/family → /portal.
- `scripts/seed.ts`: creates a staff user (from env SEED_STAFF_EMAIL), 3 demo clients with properties across all three tiers (at least one with `size_band = 'large'`), one family link, a dispatch event with completed visits + placeholder photos, and sample invoices — so every later prompt has data to render.
- Generate `src/types/database.types.ts` via `supabase gen types typescript` and document the command in the README.

## Acceptance criteria

- `supabase db push` applies cleanly to a fresh project; seed script runs end-to-end.
- Magic-link login works locally; role routing verified for staff and client.
- Manual RLS check (document it in the PR/summary): client A cannot select client B's visits; a family user cannot select invoices; anon cannot select leads.
- Build/lint/typecheck pass.
