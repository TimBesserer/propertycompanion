import { describe, expect, it, beforeEach } from 'vitest';
import {
  breakdown,
  formatCents,
  formatCentsShort,
  formatMonthly,
  formatMonthlyRange,
  formatWithTaxSuffix,
  HST_RATE,
  TAX_SUFFIX,
  taxEnabled,
} from '@/lib/money';
import { TIERS } from '@/lib/constants';

describe('tax', () => {
  beforeEach(() => {
    delete process.env.TAX_ENABLED;
  });

  it('is on by default — HST is charged from day one', () => {
    expect(taxEnabled()).toBe(true);
    expect(HST_RATE).toBe(0.13);
  });

  it('only the literal string "false" turns it off', () => {
    process.env.TAX_ENABLED = 'true';
    expect(taxEnabled()).toBe(true);
    process.env.TAX_ENABLED = 'no';
    expect(taxEnabled()).toBe(true);
    process.env.TAX_ENABLED = 'false';
    expect(taxEnabled()).toBe(false);
  });

  it('produces the worked example from the prompt: $145.00 + $18.85 = $163.85', () => {
    const result = breakdown(14500);
    expect(result.subtotalCents).toBe(14500);
    expect(result.taxCents).toBe(1885);
    expect(result.totalCents).toBe(16385);
    expect(formatCents(result.taxCents)).toBe('$18.85');
    expect(formatCents(result.totalCents)).toBe('$163.85');
    expect(result.taxLabel).toBe('HST (13%)');
  });

  it('rounds tax to the cent for every real price', () => {
    expect(breakdown(19900).totalCents).toBe(22487); // Seasons+ 199.00 -> 224.87
    expect(breakdown(9500).totalCents).toBe(10735); // Cottage Watch floor
    expect(breakdown(13500).totalCents).toBe(15255); // Cottage Watch ceiling
    expect(breakdown(7500).totalCents).toBe(8475); // handyman hour
  });
});

describe('display formatting', () => {
  beforeEach(() => {
    delete process.env.TAX_ENABLED;
  });

  it('drops the cents on whole-dollar amounts but never on part-dollars', () => {
    expect(formatCentsShort(14500)).toBe('$145');
    expect(formatCentsShort(14550)).toBe('$145.50');
  });

  it('carries "+ HST" on every displayed price', () => {
    expect(formatMonthly(14500)).toBe(`$145/month ${TAX_SUFFIX}`);
    expect(formatMonthlyRange(9500, 13500)).toBe(`$95–$135/month ${TAX_SUFFIX}`);
    expect(formatWithTaxSuffix(7500)).toBe(`$75 ${TAX_SUFFIX}`);
  });

  it('collapses a range with equal bounds to a single price', () => {
    expect(formatMonthlyRange(14500, 14500)).toBe(formatMonthly(14500));
  });

  it('formats every tier with the HST suffix', () => {
    for (const tier of TIERS) {
      const label =
        tier.monthlyCents === tier.monthlyMaxCents
          ? formatMonthly(tier.monthlyCents)
          : formatMonthlyRange(tier.monthlyCents, tier.monthlyMaxCents);
      expect(label).toContain('+ HST');
    }
  });
});
