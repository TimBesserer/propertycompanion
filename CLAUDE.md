# CLAUDE.md — Property Companion

Standing context for Claude Code. Read fully before making changes.

## What this is

Property Companion ("Watched, cut and cared for") is a home and cottage care service in Sault Ste. Marie & St. Joseph Island, Ontario, aimed at seniors aging at home and away-owners (cottages, adult kids in Toronto managing Mom and Dad's house). Property Watch checks on empty homes and cottages, spring cleanup and lawn cuts, and **a photo report to the client and their family after every visit**. Billed monthly by default; prepaying a Property Watch season is optional.

**Repositioning (2026-12-11), supersedes the pricing and positioning paragraphs below where they conflict: the business now sells two things. Property Watch** (scheduled checks of empty homes and cottages in the Soo and on St. Joseph Island, available now, weekly or every two weeks, with a snow path and end-of-driveway clearing as a quoted add-on) **and Lawn Care** (spring cleanup and cuts priced per cut, quoted per property, from April 2027, including a pre-arrival cut for cottages before the owners come up). Storm-clock snow clearing in Sault Ste. Marie (the 5 cm auto-dispatch) is shelved: don't sell it anywhere customer-facing. The monthly Seasons / Seasons+ memberships are off the site. Internally the `cottage_watch` tier id stays; its customer-facing name is Property Watch. Referral credit: $50 off for each referred client who signs.

**Positioning decision (Aug 2026, partly superseded above): the membership is sold as year-round from day one** — "fall to spring" copy is retired everywhere customer-facing.

**Launch rebaseline (2026-08-09): winter 2026-27 is skipped. The business opens with a spring lawn launch — day one is the April 2027 cleanup round, and the launch year runs April 2027 – March 2028.** Reservations are open now and nothing is charged before the first visit. `LAUNCH` in `lib/constants.ts` is the single source: `serviceStartLabel` and `firstVisitLabel` are customer-facing, `seasonLabel` is internal gates copy only and must never appear in marketing. **Anything in this repo still saying "pilot", "September 2026" or "service starts this September" is stale.**

`LAUNCH.foundingCap` (25) is a **pricing cohort, not a route cap** — after the first 25 we keep selling at the regular price. `LAUNCH.routeCapHomes` (32) is the truck's 5-hour storm-window limit and is the only thing that means "we're full". This repo is built to scale into the full business (~350 members by 2030). Build for 32, architect for 350: keep it simple, but don't paint the schema into a corner.

**Pricing (Aug 2026, superseded 2026-12-11 for the site: memberships are off, lawn is per cut and Property Watch is quoted per property; keep these constants for history, don't display them):** founding rate for the first 25 = Seasons **$145/mo**, Seasons+ **$199/mo**, locked for the member's entire first year and kept while the membership stays continuously active. Regular (standard) prices = Seasons **$165/mo**, Seasons+ **$225/mo** (`standardMonthlyCents` in `lib/constants.ts`), from the financial model's full-service pricing. Cottage Watch $95–135 has no founding discount. Marketing shows the saving in dollars, never percent. A planned **Full House tier (~$295/mo)** arrives ~spring 2028 — don't build it early.

Staff users: Tim (builds/runs the software from Guelph) plus whoever does the checks on the ground (John, Andy, Noah, and Tim when he's up). **Staff sign-in (2026-12-20):** staff access is locked to the `staff_allowlist` table (Tim, John, Andy, Noah). They sign in at `/staff` with email and password; first time or on a forgotten password they get an emailed code at `/staff/code`, then choose a password at `/staff/password`. The staff role is granted only in `lib/staff.ts` after the code or emailed link proves the address, and the database refuses it for anyone off the list. Never take a role from sign-up metadata. Billing is switched off in the staff area (`ADMIN_FEATURES.billing` in `lib/constants.ts`); money lives in the spreadsheet for now.

**Staff area cut back to the basics (2026-12-22), supersedes the admin descriptions below:** the nav is Today, Visits, Clients, Leads. A client is a person plus a property with free-form `service_notes` ("weekly visit starting Jan 5"); no tier, rate, size band or membership row is created. Visits is a work log: add a visit (client, job, date, notes), then photos and Done on the visit page, which sends the report. Handyman, junk and similar jobs are logged as visits. Dispatch, Add-ons, Campaigns, Billing, memberships, route order and the launch-gates scoreboard are switched off in `ADMIN_FEATURES` (`lib/constants.ts`), not deleted. Don't add rates or card handling to the staff area until Tim asks; what the business offers is still being worked out. Everything admin-facing must work one-handed on a phone in a truck in the snow.

## Stack & commands

- Next.js 15, App Router, TypeScript strict, Tailwind CSS
- Supabase: Postgres + RLS, Auth (magic link), Storage (visit photos)
- Stripe: subscriptions + invoices, CAD
- Resend for email; Twilio deferred (prompt 09)
- Vercel hosting

```bash
npm run dev          # local dev
npm run build        # must pass before any task is "done"
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
supabase db push     # apply migrations
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

## Architecture

```
src/
  app/
    (marketing)/          # public: home, property-watch, lawn-care, families, faq, contact, reserve (/memberships and /cottage-watch redirect)
    (portal)/portal/      # client + family portal (auth required)
    (admin)/admin/        # staff only (role = 'staff')
    api/                  # route handlers: webhooks, forms
  components/             # ui/ (primitives), marketing/, portal/, admin/
  lib/
    supabase/             # client.ts (browser), server.ts (server), admin.ts (service role — server only)
    stripe.ts
    email/                # Resend + react-email templates
  types/                  # database.types.ts (generated), domain types
supabase/migrations/
scripts/                  # stripe-setup.ts, seed.ts
docs/                     # product-brief.md
prompts/                  # ordered Claude Code build prompts
assets/brand/             # logo SVGs (copy into public/ as needed)
```

## Data model (source of truth: supabase/migrations/)

- **profiles** — extends auth.users. `role: 'client' | 'family' | 'staff'`. Phone, name, contact prefs.
- **properties** — address, type `'home' | 'cottage'`, area (Soo / St. Joe's), `size_band: 'standard' | 'large' | 'estate'` (assigned once at the quote; drives the flat pricing adder), driveway/lawn notes for quoting, gate/access notes. Owned by a client profile.
- **memberships** — property ↔ tier (`seasons | seasons_plus | cottage_watch`), monthly price in cents = tier base + size-band adder ($0 / $25 / $50 — `SIZE_BANDS` in `lib/constants.ts`; price is set per member at convert time; the first 25 convert at the founding rate ($145/$199), locked for their first year and kept while membership stays continuously active; later members convert at the standard rate ($165/$225); a member's price never changes mid-season), status (`active | paused | cancelled`), `stripe_subscription_id` nullable (null = e-transfer member), start/end dates.
- **visits** — property, type (`mow | fertilize | leaf_cleanup | eavestrough | snow | walkway | cottage_check | handyman | junk | other`), status (`scheduled | dispatched | in_progress | done | skipped`), scheduled_for, completed_at, tech notes, dispatch_event_id nullable.
- **dispatch_events** — a storm/route run: date, trigger (e.g. "7 cm overnight"), status. One event fans out to many visits.
- **visit_photos** — visit, storage path, caption, sort order. Bucket is **private**; access via signed URLs only.
- **family_links** — client profile ↔ family profile ↔ property, status (`invited | active | revoked`). Client opt-in is what creates a link.
- **leads** — reservation requests from the public form: name, phone, address, service interest, heard-from, status (`new | contacted | quoted | won | lost`), notes. Public INSERT via server route only (service role after validation) — no public table grants.
- **invoices** — membership or add-on; amount, period, status (`draft | sent | paid | void`), method (`card | etransfer`), `stripe_invoice_id` nullable.
- **add_on_jobs** — handyman ($75/hr, 1-hr min), junk runs ($89–$399 by load), christmas lights, etc.; feeds invoices.

RLS on every table. Clients see only their own rows; family see linked properties' visits/photos only (never invoices); staff see everything. Photos bucket: no public access, signed URLs generated server-side after an RLS-checked ownership query.

## Brand

Voice: plain-spoken, warm, senior-first. Short sentences. "We just come." Never corporate. Copy leads with proof and trust, not features. Reuse copy from `docs/product-brief.md` and the original landing page — it's tested and in the founders' voice.

Tokens (from the logo set / original site — wire into Tailwind config in prompt 01):

```
navy      #16405f   primary, headers, footer
navy-dark #0e2c42   hero gradient end
amber     #b0722a   CTA buttons, accents, the lit window
amber-lt  #faf3ea   warm highlight backgrounds
ink       #22303c   body text
bg        #fdfcfa   page background
line      #d8dee3   borders
slate     #66727c   secondary text
```

Type: Georgia (serif) for body at **19px base**; Helvetica/Arial (sans) for headings, buttons, prices, nav. Logos in `assets/brand/` (horizontal, stacked, icon, navy variants).

## Non-negotiables

1. **No forced prepay.** Monthly billing is the default. Since 2026-12-11 a Property Watch client may *choose* to pay the season up front (or half and half) for about 5% less than monthly; it is always optional, never required, and never the only option shown. No Stripe prices with `interval != month`: a prepaid season is an e-Transfer invoice. The trust wedge still holds; a competitor took forced prepayments and folded mid-winter.
2. **Photo reports are the product.** Every visit ends with photos. Since 2026-12-11 the report email carries the photos as attachments (resized to ~1600 px on the long edge, 4 to 6 per email) plus the visit checklist, and a short text goes out by SMS. Clients and family never need to sign in; the client portal stays off for winter 2026-27.
3. **Senior-first accessibility.** WCAG AA minimum. 19px base font, large tap targets, high contrast, no low-contrast grey-on-white. Magic-link auth only for clients and family — no passwords. (Staff are the exception: see Staff sign-in above.) The phone number is an escape hatch on every page and every error state.
4. **Family opt-in privacy.** Photos/visits are visible to a family member only after the client links them. Family never see billing.
5. **CAD everywhere; HST on hold.** Prices in cents in the DB. As of 2026-12-11 Property Companion is not HST-registered: `TAX_ENABLED` is `false`, no price on the site says "+ HST", and quotes and invoices carry no HST line. Keep the switch and the HST code path intact; registration happens before revenue passes $30,000, and then the switch flips back to `true`.
6. **Cancel anytime** must be real: a cancel path in the portal that flags staff, no dark patterns, no retention hoops.
7. **Ontario compliance guardrails in copy:** no pesticide/spraying services (needs a licensed exterminator), no regulated trades. Don't add service types that cross that line.

## Conventions

- Server Components by default; `'use client'` only where interaction demands it.
- All mutations through Server Actions or route handlers; validate with Zod at the boundary; never trust client input.
- `SUPABASE_SERVICE_ROLE_KEY` is used only in `lib/supabase/admin.ts` and only imported from server code.
- Stripe webhooks are the source of truth for payment state; UI reads DB, never Stripe directly at request time.
- Money: integer cents + `Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })`.
- Dates/times: store UTC, display America/Toronto.
- Mobile-first. Admin screens especially: the GM logs visits from a phone with gloves half-off.
- Keep dependencies minimal — this is a two-person company; every dependency is a maintenance debt.
- After schema changes: update migration files + regenerate `types/database.types.ts`, never edit generated types by hand.
- Definition of done for any prompt: `npm run build`, `lint`, and `typecheck` all pass, acceptance criteria in the prompt verified.

## What NOT to do

- Don't add features beyond the current prompt's scope; the launch year is deliberately small.
- Don't introduce a CMS, i18n, or multi-tenant abstractions. One town, one company, English.
- Don't make the marketing site depend on auth or client-side JS to render — it must be fast static/SSG.
- Don't store photos in a public bucket or hotlink them into emails. Photos reach clients only as email attachments generated server-side from the private bucket.
- Don't change pricing or tier definitions in code without flagging it — prices are business decisions from the playbook.
