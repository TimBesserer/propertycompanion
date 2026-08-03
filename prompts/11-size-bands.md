# Prompt 11 — Size-band pricing retrofit

> Retrofit only. This applies the Aug 2026 size-band pricing decision to the **already-built** app (prompts 01–10 complete). If you are building from scratch, skip this file — the band spec is already baked into prompts 02, 03, 04, 07 and 08.

## The decision (from `docs/product-brief.md`, keep consistent with it)

Published tier prices are for a **Standard** lot. The satellite measure + drive-by assigns one of three bands, once, at the quote:

| Band | Definition | Adder |
|---|---|---|
| `standard` | 1–2 car driveway, lawn under ~5,000 sq ft | $0 |
| `large` | Double-wide or long driveway, or lawn ~5,000–10,000 sq ft | +$25/mo |
| `estate` | Bigger than that — staff may decline for winter ("we're full" protects the 5 truck-hour storm cap) | +$50/mo |

Principles, non-negotiable: the adder is **flat and monthly**, identical for Seasons and Seasons+; it is set **once at convert time** and a member's price **never changes mid-season**; there is **no auto-pricing** from lot data (quoting stays human); Cottage Watch is unaffected; Stripe sees one monthly number per member — bands never create catalog prices, line items, or subscription changes.

## Build

1. **Constants** (`src/lib/constants.ts`): add
   ```ts
   export type SizeBandId = 'standard' | 'large' | 'estate';
   export const SIZE_BANDS: readonly { id: SizeBandId; label: string; definition: string; adderCents: number }[]
   ```
   with the table above ($0 / 2500 / 5000) and a `bandAdderCents(id)` helper. Add the marketing footnote to `COPY` (one constant, used verbatim everywhere it appears): *"Prices are for a standard city lot — a one- or two-car driveway and a typical lawn. Larger properties add a flat $25–50 a month; we confirm your exact price with a free quote before you join, and it never changes mid-season."*

2. **Migration** (new file in `supabase/migrations/`):
   ```sql
   alter table properties add column size_band text not null default 'standard'
     check (size_band in ('standard','large','estate'));
   ```
   Existing properties correctly default to `standard` — nobody's price moves. Regenerate `src/types/database.types.ts` with `supabase gen types typescript` (never hand-edit); if no live project is linked, write the migration, patch the generated types as a clearly-logged temporary measure, and add the regen command to `MANUAL-CHECKS.md`.

3. **Convert flow** (`ConvertLeadForm` + `convertLeadToMember` in `app/(admin)/admin/leads/actions.ts`): add a size-band field — three large tap targets (radio group styled as buttons; this is used on a phone), Standard preselected, each showing label + adder ("Large · +$25/mo") with the plain-language definition underneath. Price prefill becomes **tier base + band adder**, recomputing when either tier or band changes, still editable (the founding rate we shook hands on is the one that counts). Zod-validate `size_band` server-side; store it on the property row. Skip the band field when the tier is Cottage Watch.

4. **Admin member detail** (`app/(admin)/admin/members/[id]/page.tsx`): show the band with the property notes; make it editable via a server action (same three-button picker). Editing the band **never silently reprices** — if the band changes, show a plain note: "Band updated. The membership price didn't change — edit it deliberately if it should." (Mid-season price changes break the founding-rate promise; a band fix is usually a data correction.)

5. **Marketing**: render `COPY` footnote (a) under the tier cards on `/`, (b) on `/memberships` alongside a short expanded explainer (what Standard covers, the flat adders, band set once by the free quote, bill never moves after that). Keep the "+ HST" suffix coming from the shared formatter. Add one FAQ to `lib/faq.ts` (memberships/billing group): *"What if my driveway or lawn is bigger than average?"* — answer in the site voice from the footnote copy.

6. **Seed** (`scripts/seed.ts`): give at least one demo home property `size_band: 'large'` with a price that includes the adder, so admin screens render band data.

## Out of scope

No satellite-measure automation, no per-visit or variable billing, no band surcharges as Stripe line items, no portal-facing band management (clients see their price, not plumbing). Don't touch `audit-invariants` beyond confirming it still passes.

## Acceptance criteria

- Convert a lead as Seasons + Large: price prefills $170; changing band back to Standard reprices to $145; the saved property carries `size_band = 'large'`.
- Cottage Watch convert flow shows no band field.
- Member detail shows and edits the band; editing it does not change `monthly_price_cents`.
- Footnote appears on `/` and `/memberships` from the single `COPY` constant (grep: the sentence exists exactly once in `src/`).
- Migration applies cleanly; existing rows read `standard`; seed runs end-to-end.
- `npm run audit:invariants` still passes; no non-monthly Stripe price introduced.
- Build/lint/typecheck pass.
