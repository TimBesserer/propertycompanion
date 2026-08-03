# Prompt 07 — Payments (Stripe + e-transfer)

Monthly billing, **after the work, never a season ahead**. Two rails: Stripe card subscriptions (the Toronto-daughter path) and manually recorded e-transfers (the common senior path — a first-class flow, not an afterthought). Add-ons bill as one-off invoice items.

## Ground rules

- CAD only, integer cents. **Every Stripe price is `interval: month`** — creating any non-monthly or prepaid price is a bug.
- Membership prices are per-member (founding rates vary); use per-subscription price overrides or one price object per membership created at attach time — don't force members onto shared fixed prices for Cottage Watch's $95–135 range.
- A member's `monthly_price_cents` already **includes** their size-band adder (set at convert time, prompt 04). Stripe sees one monthly number per member — bands never create separate catalog prices, line items, or mid-season price changes.
- Tax: **we charge 13% HST — `TAX_ENABLED` defaults to `true`.** Apply a 13% Ontario HST tax rate (manual Stripe tax rate is fine; Stripe Tax optional) on every subscription and one-off invoice, both rails — e-transfer invoices show the HST line too. Membership prices in the DB are pre-tax; invoices show subtotal + HST + total. The flag stays only as an emergency off-switch, no code change to flip.
- Webhooks are the source of truth; the app reads the DB only.

## Build

1. **`scripts/stripe-setup.ts`** — idempotent: creates/updates Products for the three tiers + a generic "Add-on services" product; stores IDs in a `stripe_refs` table or config. Run once per environment.
2. **Attach billing to a membership** (admin action, from the member page):
   - Card path: create Stripe Customer (email/name/phone), Subscription with `billing_cycle_anchor` = first of next month, `proration_behavior: none`, price = member's monthly_price_cents. Send the client a Stripe-hosted payment-method setup link (Checkout in setup mode) via email — the senior's kid can complete it from Toronto.
   - E-transfer path: no Stripe objects; membership `billing_method = 'etransfer'`.
3. **Invoices in the DB** as the unified ledger (both rails):
   - Card: on `invoice.paid` / `invoice.payment_failed` webhooks, upsert our invoices row (period label, amount, status, stripe_invoice_id).
   - E-transfer: monthly generation action (admin button "Generate this month's e-transfer invoices" — cron can come later) creates `sent` invoices; admin marks paid when the e-transfer lands (paid_at, method).
   - Add-ons: from an add_on_job, "Invoice it" → card members get a Stripe one-off invoice item on next cycle (or immediate invoice — pick one and document), e-transfer members get it added to the month's invoice.
4. **Webhook route** `api/webhooks/stripe`: signature-verified, idempotent (event id table), handles `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated/deleted`. Payment failure → email staff + warm email to client ("card didn't go through — no rush, here's a link, or just e-transfer/call us"). Never suspend service automatically — that's a phone call, staff decision.
5. **Portal billing page** (fills prompt 05's placeholder): membership + price + founding badge, billing method, invoice history (period, amount, status, paid date), "Update card" (Stripe billing portal or fresh setup link), receipts (Resend receipt email on paid: "Paid — {period}. Thank you."). E-transfer members see: amount, the e-transfer address, "we mark it received within a day".
6. **Admin billing view** (`/admin/billing`): month at a glance — who's paid, who's outstanding, card vs e-transfer, one-tap mark-paid, failed-payment flags. This doubles as the shared "dashboard both partners can see" from the MOU.

## Acceptance criteria

- Stripe test clock (or manual invoice trigger): card membership produces a paid invoice row + receipt email; failed payment produces both staff and client emails, no service change.
- E-transfer month-generate + mark-paid flow works; ledger shows both rails uniformly.
- Add-on job → invoice on both rails.
- Grep/audit confirms no non-monthly price or prepay path exists.
- Test invoices on both rails show subtotal, 13% HST line, and correct total (e.g. Seasons: $145.00 + $18.85 HST = $163.85).
- Family-role users still see no billing data anywhere.
- Build/lint/typecheck pass.
