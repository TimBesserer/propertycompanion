import { describe, expect, it } from 'vitest';
import { safeNextPath } from '@/lib/safe-redirect';
import { firstOfNextMonthUnix, periodLabel, previousPeriodLabel } from '@/lib/billing/period';
import { rateLimit } from '@/lib/rate-limit';
import { visitLabel, visitSummary, visitStatusLabel } from '@/lib/visit-labels';
import { BUSINESS } from '@/lib/constants';

describe('safeNextPath — auth callback open redirect', () => {
  it('allows an ordinary in-site path', () => {
    expect(safeNextPath('/portal/visits')).toBe('/portal/visits');
  });

  it('refuses to leave the site', () => {
    expect(safeNextPath('//evil.example.com')).toBe('/portal');
    expect(safeNextPath('https://evil.example.com')).toBe('/portal');
    expect(safeNextPath('/\\evil.example.com')).toBe('/portal');
    expect(safeNextPath('javascript:alert(1)')).toBe('/portal');
  });

  it('falls back when there is nothing to go to', () => {
    expect(safeNextPath(null)).toBe('/portal');
    expect(safeNextPath(undefined, '/admin')).toBe('/admin');
  });
});

describe('billing period — the no-prepay anchor', () => {
  it('always lands on the first of the following month', () => {
    for (const iso of ['2026-09-15T12:00:00Z', '2026-12-31T23:59:00Z', '2027-01-01T00:00:00Z']) {
      const anchor = new Date(firstOfNextMonthUnix(new Date(iso)) * 1000);
      expect(anchor.getUTCDate()).toBe(1);
      expect(anchor.getTime()).toBeGreaterThan(new Date(iso).getTime());
    }
  });

  it('rolls the year over correctly', () => {
    const anchor = new Date(firstOfNextMonthUnix(new Date('2026-12-05T12:00:00Z')) * 1000);
    expect(anchor.getUTCFullYear()).toBe(2027);
    expect(anchor.getUTCMonth()).toBe(0);
  });

  it('labels periods the way a member reads them', () => {
    expect(periodLabel(new Date('2026-11-10T12:00:00Z'))).toBe('November 2026');
    expect(previousPeriodLabel(new Date('2027-01-10T12:00:00Z'))).toBe('December 2026');
  });
});

describe('rateLimit', () => {
  it('allows the limit then blocks', () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 5; i += 1) expect(rateLimit(key, 5).ok).toBe(true);
    const blocked = rateLimit(key, 5);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('keeps separate callers separate', () => {
    const a = `a-${Math.random()}`;
    const b = `b-${Math.random()}`;
    for (let i = 0; i < 5; i += 1) rateLimit(a, 5);
    expect(rateLimit(b, 5).ok).toBe(true);
  });
});

describe('visit labels — no raw enum ever reaches a client', () => {
  it('turns database values into plain language', () => {
    expect(visitLabel('eavestrough')).toBe('Eavestroughs cleaned');
    expect(visitLabel('snow')).toBe('Snow cleared');
    expect(visitSummary('snow')).toMatch(/ridge/);
    expect(visitStatusLabel('dispatched')).toBe('On the way');
  });

  it('falls back rather than showing a raw value', () => {
    expect(visitLabel('something_new')).toBe('Visit');
  });
});

describe('the phone number lives in exactly one constant', () => {
  it('is the placeholder until launch', () => {
    expect(BUSINESS.phone).toBe('705-555-0123');
    expect(BUSINESS.phoneHref).toBe('tel:+17055550123');
  });
});
