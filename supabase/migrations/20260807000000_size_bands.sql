-- ===========================================================================
-- Property size bands (Aug 2026 pricing decision)
--
-- Published tier prices are for a Standard lot. The quote assigns one band,
-- once, and it adds a flat monthly amount ($0 / $25 / $50) to the member's
-- price. The adder lives in the membership's monthly_price_cents — this column
-- records *why* that number is what it is. No auto-pricing, no Stripe line
-- items, no mid-season repricing.
--
-- Existing rows default to 'standard', so nobody's price moves.
-- ===========================================================================

alter table public.properties
  add column size_band text not null default 'standard'
  check (size_band in ('standard', 'large', 'estate'));

comment on column public.properties.size_band is
  'Lot size band set once at the quote: standard ($0), large (+$25/mo), estate (+$50/mo). Drives the flat pricing adder; never repriced automatically.';
