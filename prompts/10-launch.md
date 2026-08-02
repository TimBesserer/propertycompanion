# Prompt 10 — Hardening, audit, and launch

Get the pilot production-ready. Nothing new gets built; everything gets verified.

## 1. Test pass

- Set up Playwright. Cover the money paths end-to-end against a seeded local stack:
  - Reserve form → lead → admin convert → member.
  - Magic-link login for client / family / staff role routing.
  - Visit done + photos → portal timeline shows it (family sees it, second family user doesn't).
  - Stripe (test mode): attach card billing → invoice paid webhook → portal billing reflects it.
  - Cancel-request flow.
- Unit tests (Vitest) for: Zod schemas, price/formatting helpers, notification recipient resolution, RLS-sensitive server actions (mock the auth context).

## 2. Security audit (fix everything found)

- RLS: run through the matrix as anon, client A, client B, family, staff via supabase-js — every table, plus storage signed-URL flow. Document results in `docs/security-checklist.md`.
- Confirm service-role key only in server-only modules; no secrets in client bundles (`next build` output check).
- Webhook signature verification + idempotency re-tested. Rate limiting on public forms. Auth callback open-redirect check.
- Headers: sensible CSP, HSTS, X-Frame-Options via next config/middleware.

## 3. Accessibility & seniors pass

- axe run on every route: zero critical/serious.
- Manual: 200% zoom, keyboard-only, iOS VoiceOver on portal home + a visit page. 19px+ body confirmed everywhere; AA contrast (especially amber usage).
- Error states all include the phone number.

## 4. Content & SEO

- Copy proofread against `docs/product-brief.md` — pricing, inclusions, the compliance lines (no spraying; no prepay). Real phone number replaces 705-555-0123 **everywhere** (grep for 555).
- LocalBusiness structured data (JSON-LD) on the home page: name, area served (Sault Ste. Marie, St. Joseph Township), phone, hours 7am–9pm.
- OG images render; sitemap/robots verified; 404 page on-brand with the phone number.

## 5. Deploy

- Vercel project: envs for preview/production (production `SMS_DRY_RUN` decision explicit; `TAX_ENABLED=true` — we charge HST; verify the 13% line on a production test invoice and "+ HST" on all displayed prices).
- Supabase production project: migrations pushed, storage bucket private, auth email templates branded (magic-link email is a client touchpoint — warm copy, big button).
- Stripe live mode: run `stripe-setup.ts`, register the production webhook, confirm CAD.
- Resend: domain verified (SPF/DKIM) so report emails don't land in spam — this matters more than anything else in this list; the product is an email/text arriving.
- Domain + www redirect + HTTPS. Uptime check (free tier) on `/` and `/api/health` (add a trivial health route).
- `docs/runbook.md`: how to check webhooks, resend a report, mark e-transfer paid, run a dispatch, and who to call when (Tim).

## Acceptance criteria

- Full Playwright suite green in CI (GitHub Action on push).
- Security checklist complete with zero open highs; axe zero critical/serious.
- Lighthouse mobile on `/`: ≥90 performance, ≥95 accessibility/SEO.
- A real end-to-end dress rehearsal in production with a test member (Tim's own cottage is the first Cottage Watch client — use it): reserve → convert → visit + photos → report email/SMS → invoice → paid. Screenshots in the summary.
- `grep -ri "555-0123" src/` returns nothing.
