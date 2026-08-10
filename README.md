# Property Companion — Web Platform

**The Mow & Snow Company · Sault Ste. Marie & St. Joseph Island, Ontario**

One year-round home care membership for Soo seniors and away owners: lawn, leaves, eavestroughs, snow at 5 cm with the ridge included — and a **photo to the family after every visit**. Billed monthly, never a season ahead.

This repo is the web platform for the **founding cohort (founding rate for the first 25 memberships; service starts April 2027)**, sold as a year-round membership from day one and built so it scales cleanly into the full business. Rebaselined 2026-08-09: winter 2026-27 is skipped, day one is the April 2027 spring cleanup, and the launch year runs April 2027 – March 2028 (internally, that is the gates window). It covers:

1. **Marketing site** — the public face: memberships, pricing, trust story, FAQ
2. **Booking / signup flow** — reserve a founding spot, satellite-quote-assisted lead intake
3. **Client portal** — login, visit history, **photo reports**, invoices, family sharing
4. **Payments** — Stripe monthly billing (card), with manual e-transfer recording
5. **Admin dashboard** — members, properties, routes, visit logging + photo upload, dispatch, invoicing

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router, TypeScript) | One codebase for marketing + app, deploys to Vercel |
| Styling | Tailwind CSS | Fast, consistent with the brand tokens in `CLAUDE.md` |
| Auth / DB / Storage | Supabase | Postgres + Row Level Security, magic-link auth (senior-friendly), photo storage with signed URLs |
| Payments | Stripe | Monthly subscriptions in CAD, Apple/Google Pay, works in Canada |
| Email | Resend | Transactional email (visit reports, receipts, magic links) |
| SMS (later) | Twilio | "We're coming today" dispatch texts — deferred, see `prompts/09` |
| Hosting | Vercel | Zero-ops for a two-person company |

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3000
```

### Checks

```bash
npm run lint && npm run typecheck   # eslint + tsc --noEmit
npm run test                        # vitest unit tests
npm run build && npm run test:e2e   # playwright: public, accessibility, money paths
npm run audit:invariants            # monthly-only pricing, no prepay, key confinement, private photos
```

`BUILDLOG.md` records what was built and why, prompt by prompt. `MANUAL-CHECKS.md` lists everything
that needs a live service before launch. `docs/runbook.md` is the day-to-day operations guide and
`docs/security-checklist.md` the security posture.

### Environment variables

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project → Settings → API (server only, never exposed) |
| `STRIPE_SECRET_KEY` | Stripe dashboard → Developers → API keys |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe dashboard → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | `stripe listen --forward-to localhost:3000/api/webhooks/stripe` |
| `RESEND_API_KEY` | resend.com dashboard |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally, production URL when deployed |

### Supabase setup

Migrations live in `supabase/migrations/`. With the [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase link --project-ref <project-ref>
supabase db push
npm run seed                 # staff + 3 demo clients + storm + photos + invoices
```

**Regenerate database types after any schema change** (never hand-edit the output):

```bash
supabase gen types typescript --project-id <project-ref> > src/types/database.types.ts
```

### Stripe setup

Products/prices are created by `scripts/stripe-setup.ts` (built in prompt 07):
Founding rate (first 25 memberships, locked for year one — April 2027 to March 2028): Seasons **$145/mo**, Seasons+ **$199/mo**. Regular prices, charged from membership 26 onward: Seasons **$165/mo**, Seasons+ **$225/mo**. Cottage Watch **$95–135/mo** (no founding discount), plus one-off add-on invoicing. All prices CAD, plus 13% HST. Tax stays behind a `TAX_ENABLED` flag, default **on**.

## Building this site with Claude Code

The site is built in ordered steps. Each file in `prompts/` is a complete, self-contained prompt: open Claude Code in this repo and work through them **in order** — each one builds on the last and ends with acceptance criteria to verify before moving on.

| # | Prompt | What it builds |
|---|---|---|
| 00 | `prompts/00-context.md` | Read this first in any session — project context primer |
| 01 | `prompts/01-scaffold.md` | Next.js + Tailwind + Supabase/Stripe clients, brand tokens, layout shell |
| 02 | `prompts/02-database-auth.md` | Full schema + RLS, magic-link auth, role-based route protection |
| 03 | `prompts/03-marketing-site.md` | Public pages: home, memberships, cottage watch, for-families, FAQ, contact |
| 04 | `prompts/04-booking-flow.md` | Reserve-a-spot flow → leads table + email notification + admin review |
| 05 | `prompts/05-client-portal.md` | Portal shell: dashboard, membership, visit history |
| 06 | `prompts/06-photo-reports.md` | Visit photo timeline, family sharing, report emails |
| 07 | `prompts/07-stripe-payments.md` | Subscriptions, invoices, webhooks, e-transfer recording, receipts |
| 08 | `prompts/08-admin-dashboard.md` | Admin: members, properties, visit logging + photo upload, dispatch day |
| 09 | `prompts/09-notifications.md` | Dispatch texts/emails ("we're coming today"), review & referral asks |
| 10 | `prompts/10-launch.md` | Testing, accessibility audit, SEO, deploy to Vercel |

`CLAUDE.md` in the repo root gives Claude Code the standing context (architecture, data model, brand, guardrails). Keep it updated as decisions change.

## Non-negotiables (the product IS the trust)

- **Monthly billing only. No prepay, ever.** Nothing in the UI or Stripe config may collect a season ahead.
- **Photo proof after every visit** — the photo report is the core product, not a feature.
- **Senior-first accessibility**: 18px+ base type, WCAG AA contrast, magic-link login (no passwords to remember), phone number visible on every page.
- **Photos are private.** Signed URLs only; a family member sees a property's photos only after the client opts them in.
- **Cancel anytime** — visible, honest, one click or one phone call.

## Reference documents

The business source docs live in `C:\Work\NorthWatch` (not in this repo): investment one-pager, playbook, financial model, flyer, print set, market research, and the brand logo set. `docs/product-brief.md` in this repo summarizes what the site needs from them.
