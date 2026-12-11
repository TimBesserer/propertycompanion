/**
 * Money and tax helpers. Integer cents everywhere; CAD everywhere.
 *
 * Decision (Aug 2026): we charge 13% Ontario HST and price "plus HST" like
 * the rest of the market.
 *
 * On hold since 2026-12-11: Property Companion is not HST-registered yet, so
 * TAX_ENABLED=false in every environment — no "+ HST" suffix, no HST line on
 * quotes or invoices. Registration happens before revenue passes $30,000;
 * then the env flips back to true. Keep this code path intact. The code
 * default stays on, so a missing variable errs towards charging tax.
 */

export const HST_RATE = 0.13;

export function taxEnabled(): boolean {
  // Default on. Only the literal string 'false' turns it off.
  return process.env.TAX_ENABLED !== 'false';
}

const cad = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
});

const cadWhole = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** $145.00 */
export function formatCents(cents: number): string {
  return cad.format(cents / 100);
}

/** $145 (drops .00 when the amount is whole dollars) */
export function formatCentsShort(cents: number): string {
  return cents % 100 === 0 ? cadWhole.format(cents / 100) : cad.format(cents / 100);
}

/** The suffix every displayed price carries. Never hand-type this. */
export const TAX_SUFFIX = '+ HST';

/** "$145/month + HST" — the canonical monthly price string. */
export function formatMonthly(cents: number, opts?: { period?: string }): string {
  const period = opts?.period ?? 'month';
  const base = `${formatCentsShort(cents)}/${period}`;
  return taxEnabled() ? `${base} ${TAX_SUFFIX}` : base;
}

/** "$95–$135/month + HST" for ranged tiers. */
export function formatMonthlyRange(minCents: number, maxCents: number): string {
  if (minCents === maxCents) return formatMonthly(minCents);
  const base = `${formatCentsShort(minCents)}–${formatCentsShort(maxCents)}/month`;
  return taxEnabled() ? `${base} ${TAX_SUFFIX}` : base;
}

/** "$145 + HST" — one-off amounts (add-ons, invoice lines). */
export function formatWithTaxSuffix(cents: number): string {
  const base = formatCentsShort(cents);
  return taxEnabled() ? `${base} ${TAX_SUFFIX}` : base;
}

export type TaxBreakdown = {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  taxRate: number;
  taxLabel: string;
};

/** Subtotal → HST → total. Rounds tax half-up to the cent. */
export function breakdown(subtotalCents: number): TaxBreakdown {
  const rate = taxEnabled() ? HST_RATE : 0;
  const taxCents = Math.round(subtotalCents * rate);
  return {
    subtotalCents,
    taxCents,
    totalCents: subtotalCents + taxCents,
    taxRate: rate,
    taxLabel: `HST (${Math.round(rate * 100)}%)`,
  };
}
