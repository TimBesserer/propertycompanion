import 'server-only';

import Stripe from 'stripe';

/** Pinned API version — upgrades are a deliberate act, not a surprise. */
export const STRIPE_API_VERSION = '2024-12-18.acacia' as const;

let cached: Stripe | null = null;

/**
 * Server-side Stripe client. Throws if the key is missing so a misconfigured
 * deploy fails loudly instead of silently skipping billing.
 */
export function getStripe(): Stripe {
  if (cached) return cached;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  cached = new Stripe(key, {
    apiVersion: STRIPE_API_VERSION as Stripe.LatestApiVersion,
    typescript: true,
    appInfo: { name: 'Property Companion', version: '0.1.0' },
  });
  return cached;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** CAD, always. Nothing in this app bills in another currency. */
export const CURRENCY = 'cad' as const;
