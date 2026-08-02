import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';

/** Stable keys written by `scripts/stripe-setup.ts`. */
export type StripeRefKey =
  | 'product:seasons'
  | 'product:seasons_plus'
  | 'product:cottage_watch'
  | 'product:add_ons'
  | 'tax_rate:hst';

export async function getStripeRef(key: StripeRefKey): Promise<string | null> {
  const db = createAdminClient();
  const { data } = await db.from('stripe_refs').select('stripe_id').eq('key', key).maybeSingle();
  return data?.stripe_id ?? null;
}

/**
 * The HST tax rate id. The env var wins so a deploy can be pointed at a
 * specific rate without touching the database; otherwise we use whatever
 * stripe-setup wrote.
 */
export async function getHstTaxRateId(): Promise<string | null> {
  return process.env.STRIPE_HST_TAX_RATE_ID || (await getStripeRef('tax_rate:hst'));
}
