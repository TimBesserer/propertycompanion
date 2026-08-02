/**
 * Only ever redirect to a path on this site. Blocks `//evil.com` and
 * `https://evil.com` style open redirects on the auth callback.
 */
export function safeNextPath(next: string | null | undefined, fallback = '/portal'): string {
  if (!next) return fallback;
  if (!next.startsWith('/')) return fallback;
  if (next.startsWith('//')) return fallback;
  if (next.includes('\\')) return fallback;
  return next;
}
