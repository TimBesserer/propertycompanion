# CLAUDE.md — Property Companion

Standing context for Claude Code. Read fully before making changes.

## What this is

Property Companion ("The Mow & Snow Company") is a year-round home care membership in Sault Ste. Marie & St. Joseph Island, Ontario, aimed at seniors aging at home and away-owners (cottages, adult kids in Toronto managing Mom and Dad's house). Spring cleanup and summer mowing as-the-lawn-needs-it, fall fertilizer/leaves/eavestroughs, winter snow clearing auto-dispatched at 5 cm, and **a photo report to the client and their family after every visit**. Billed monthly, never a season ahead.

**Positioning decision (Aug 2026): the membership is sold as year-round from day one** — "fall to spring" copy is retired everywhere customer-facing.

**Launch rebaseline (2026-08-09): winter 2026-27 is skipped. The business opens with a spring lawn launch — day one is the April 2027 cleanup round, and the launch year runs April 2027 – March 2028.** Reservations are open now and nothing is charged before the first visit. `LAUNCH` in `lib/constants.ts` is the single source: `serviceStartLabel` and `firstVisitLabel` are customer-facing, `seasonLabel` is internal gates copy only and must never appear in marketing. **Anything in this repo still saying "pilot", "September 2026" or "service starts this September" is stale.**

`LAUNCH.foundingCap` (25) is a **pricing cohort, not a route cap** — after the first 25 we keep selling at the regular price. `LAUNCH.routeCapHomes` (32) is the truck's 5-hour storm-window limit and is the only thing that means "we're full". This repo is built to scale into the full business (~350 members by 2030). Build for 32, architect for 350: keep it simple, but don't paint the schema into a corner.

**Pricing (Aug 2026):** founding rate for the first 25 = Seasons **$145/mo**, Seasons+ **$199/mo**, locked for the member's entire first year and kept while the membership stays continuously active. Regular (standard) prices = Seasons **$165/mo**, Seasons+ **$225/mo** (`standardMonthlyCents` in `lib/constants.ts`), from the financial model's full-service pricing. Cottage Watch $95–135 has no founding discount. Marketing shows the saving in dollars, never percent. A planned **Full House tier (~$295/mo)** arrives ~spring 2028 — don't build it early.

Two staff users: Tim (builds/runs the software from Guelph) and the GM (delivers service on the ground in the Soo). Everything admin-facing must work one-handed on a phone in a truck in the snow.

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
    (marketing)/          # public: home, memberships, cottage-watch, families, faq, contact, reserve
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

1. **No prepay, ever.** Monthly billing after the work. No annual plans, no "pay for the season" options, no Stripe prices with `interval != month`. This is the trust wedge; a competitor took prepayments and folded mid-winter.
2. **Photo reports are the product.** Every visit ends with photos. The portal timeline and the family share are first-class, not afterthoughts.
3. **Senior-first accessibility.** WCAG AA minimum. 19px base font, large tap targets, high contrast, no low-contrast grey-on-white. Magic-link auth only — no passwords. The phone number is an escape hatch on every page and every error state.
4. **Family opt-in privacy.** Photos/visits are visible to a family member only after the client links them. Family never see billing.
5. **CAD everywhere, plus HST.** Prices in cents in the DB. We charge 13% HST from day one. Displayed prices say "+ HST"; invoices show the HST line. Keep it behind `TAX_ENABLED` (default `true`) as an emergency off-switch, but do not build any tax-free pricing path into the UI.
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
- Don't store photos in the public bucket or hotlink them into emails (email gets a login link, not the photo).
- Don't change pricing or tier definitions in code without flagging it — prices are business decisions from the playbook.
