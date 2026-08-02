/**
 * Dead-simple in-memory sliding-window limiter for the public forms.
 *
 * 25 members and a handful of form submissions a week do not justify Redis.
 * A single Vercel instance holding a Map is plenty; the worst case on a cold
 * start is that somebody gets one extra attempt. No CAPTCHA — the audience is
 * seniors, and a puzzle that keeps out a bot keeps out a customer too.
 */
type Hit = { count: number; resetAt: number };

const buckets = new Map<string, Hit>();

export type RateLimitResult = { ok: boolean; retryAfterSeconds: number };

export function rateLimit(key: string, limit = 5, windowMs = 10 * 60 * 1000): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  if (existing.count > limit) {
    return { ok: false, retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfterSeconds: 0 };
}

/** Keeps the Map from growing without bound on a long-lived instance. */
export function sweepRateLimits() {
  const now = Date.now();
  for (const [key, hit] of buckets) {
    if (hit.resetAt <= now) buckets.delete(key);
  }
}
