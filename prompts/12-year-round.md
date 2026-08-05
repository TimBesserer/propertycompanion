# 12 — Year-round membership + founding/standard pricing (retrofit)

> **Status: APPLIED 2026-08-05** (directly via Cowork, not run through Claude Code).
> This file is the change record so the prompt series stays the source of truth.
> If you re-run the series from scratch, run this after 11-size-bands.

## The decision (kitchen-table, Aug 2026)

Sell the full year-round Property Companion from day one instead of a Sept–Mar
"founding season." The pilot still exists — but only internally, as the gates /
kitchen-table review window. Customer-facing copy never says "pilot" or "fall
to spring" again.

Why: continuation-by-default beats a February conversion ask; a Sept–Mar lapse
hands the commodity competitor's April early-renewal pre-sale a poaching window;
summer delivery for ≤25 homes is the easiest season in the capacity model.

## Pricing

| Tier | Founding rate (first 25) | Regular price |
|---|---|---|
| Seasons | $145/mo | $165/mo |
| Seasons+ | $199/mo | $225/mo |
| Cottage Watch | $95–135/mo | same (no discount) |

- Regular prices come from the financial model's full-service Assumptions tab —
  they are the prices the 4-year plan is built on. Do not change either list
  without flagging it; prices are business decisions.
- Founding rate is **locked for the member's entire first year** and kept for as
  long as the membership stays continuously active. Cancel and rejoin = regular
  price, back of the waitlist. (This is the winter-cherry-picker defense.)
- Marketing shows the saving in **dollars, never percent** ("Save $20 every
  month"), and shows the regular price struck through beside the founding rate.
- Size-band adders (+$25/+$50) and "+ HST" are unchanged and apply on top.
- A **Full House** tier (~$295/mo) exists in the financial model from fall 2027.
  It launches as a spring 2027 upsell. Do NOT build or display it yet.

## Summer scope (what the year-round tiers add)

- **Seasons**: April spring cleanup; mowing May–mid-Oct *as the lawn needs it*
  (weekly in the June flush, easing off in dry spells — "we just come" applied
  to grass).
- **Seasons+**: full lawn program (fertilizer spring/summer/fall + overseeding);
  eavestroughs cleaned **twice** a year (spring + after leaf drop).
- **Cottage Watch**: spring opening added as the mirror of fall closing.

## What was changed

- `src/lib/constants.ts` — `Tier.standardMonthlyCents` (new, required);
  `hasFoundingRate()` / `foundingSavesDollars()` helpers; year-round taglines,
  price notes, features and detail for all three tiers; `PILOT.serviceStartLabel`;
  `COPY.heroHeadline` → "…every season."; `COPY.foundingLine`, `COPY.foundingRateLine`.
- `src/components/marketing/TierCards.tsx` — new `TierPrice` block: struck-through
  regular price (with `sr-only` "Regular price" for screen readers), founding rate,
  dollars-saved line in navy (AA contrast).
- `src/app/(marketing)/page.tsx` — hero sub-copy spring-to-fall; founding banner
  sells the rate lock; "Pick your membership" heading loses "September to March";
  step 2 covers the whole year; meta/OG descriptions year-round.
- `src/app/(marketing)/memberships/page.tsx` — "all year round" header; founding
  price block per tier; founding-deal section rewritten to the rate-lock promise.
- `src/app/(marketing)/cottage-watch/page.tsx` — "Fall closing, spring opening."
- `src/lib/faq.ts` — "When exactly do you come?" covers four seasons; new
  "What do you do in the summer?" (home page) and "What is the founding rate?";
  "What if I only want a few months?" answers the pause/rejoin question honestly.
- `src/lib/seo.ts`, `src/app/llms.txt/route.ts`, `src/app/opengraph-image.tsx`,
  `src/app/(marketing)/reserve/page.tsx` — seasonal language sweep; llms.txt
  carries founding + regular prices.
- `CLAUDE.md`, `README.md`, `docs/product-brief.md` — repositioned so future
  prompts don't reintroduce "fall to spring"; pricing tables updated.

Deliberately unchanged: Stripe/billing code (subscriptions are already monthly
with no end date — year-round just means not ending them in March), size bands,
add-ons, admin convert flow (converts at `monthlyCents` = founding rate while
founding spots remain), `PILOT.seasonLabel` (internal gates only).

## Acceptance criteria

- [ ] `npm run build`, `npm run lint`, `npm run typecheck` all pass
- [ ] No customer-facing occurrence of "fall to spring", "September to March",
      or "pilot" (grep `src/app/(marketing)`, `src/lib/constants.ts`,
      `src/lib/faq.ts`, `src/lib/seo.ts`, `src/app/llms.txt`)
- [ ] Tier cards show struck-through $165/$225 beside $145/$199 with the
      dollars-saved line; Cottage Watch shows no strikethrough
- [ ] Screen reader announces "Regular price $165/month" before the founding rate
- [ ] `/llms.txt` lists founding + regular prices and year-round scope
- [ ] FAQ answers the "can I pause for the season?" question with the honest
      rate-forfeiture rule — no dark patterns anywhere

## Follow-ups outside this repo

- Welcome pack "season guide" page (C:\Work\NorthWatch\print) still describes
  Sept–Mar — needs a reprint pass before September.
- Financial model: add the year-round founding-cohort block (summer 2027
  founding revenue ≈ +$15K less ~$6–7K delivery) when convenient.
- July 2027: founding step-up letter (rate ends at first anniversary; regular
  price from month 13) goes out with the year-in-review photos.
