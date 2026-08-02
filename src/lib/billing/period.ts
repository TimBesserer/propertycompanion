const TZ = 'America/Toronto';

/** "November 2026" — the label a member reads on their invoice. */
export function periodLabel(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric', timeZone: TZ }).format(date);
}

export function previousPeriodLabel(date: Date = new Date()): string {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return periodLabel(d);
}

/**
 * Midnight on the first of next month, in Toronto, as a Unix timestamp.
 *
 * This is the subscription's `billing_cycle_anchor`: it is what guarantees the
 * member is charged **after** a month of work rather than on the day they sign
 * up. There is no code path that bills before service.
 */
export function firstOfNextMonthUnix(now: Date = new Date()): number {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  // Toronto is UTC-5/-4, so 05:00 UTC on the 1st is safely on or after local
  // midnight without ever landing in the previous month.
  const anchor = Date.UTC(year, month + 1, 1, 5, 0, 0);
  return Math.floor(anchor / 1000);
}
