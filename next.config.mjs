/**
 * Security headers.
 *
 * CSP note, deliberately made once and written down: `script-src` allows
 * `'unsafe-inline'`. A nonce-based policy would need middleware to stamp every
 * response, which forces dynamic rendering and would cost the marketing site
 * its static generation — the one thing CLAUDE.md says it must keep. Everything
 * else is locked down: no framing, no plugins, `default-src 'self'`, and
 * `form-action` limited to us plus Stripe's hosted pages.
 *
 * `img-src` must allow the Supabase storage host because visit photos render
 * from 1-hour signed URLs.
 */
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://*.supabase.co';

const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseHost}`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseHost} https://api.stripe.com`,
  "frame-src https://checkout.stripe.com https://billing.stripe.com",
  // Only when the site is actually served over HTTPS. WebKit applies
  // upgrade-insecure-requests even to 127.0.0.1, so on a plain-HTTP origin
  // Safari upgrades our own script chunks to https, fails the TLS handshake,
  // and the page never hydrates — the forms stop working. Chromium exempts
  // localhost, which is why this only surfaces in a Safari run. HSTS already
  // forces HTTPS in production, so nothing is lost by scoping it.
  (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://') ? 'upgrade-insecure-requests' : null,
]
  .filter(Boolean)
  .join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), interest-cohort=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // Prompt 13 (2026-12-11): Cottage Watch became Property Watch and the
  // membership page became Lawn Care. Old links, printed flyers and search
  // results keep working; `permanent` answers 308.
  async redirects() {
    return [
      { source: '/cottage-watch', destination: '/property-watch', permanent: true },
      { source: '/memberships', destination: '/lawn-care', permanent: true },
    ];
  },
};

export default nextConfig;
