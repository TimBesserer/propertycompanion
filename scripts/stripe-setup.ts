/**
 * Create (or update) the Stripe objects this business needs, once per
 * environment. Idempotent: re-running updates the same objects and rewrites
 * the same rows in `stripe_refs`.
 *
 *   npm run stripe:setup
 *
 * What it does NOT do: create recurring prices. Founding rates vary per member
 * (Cottage Watch is a $95–135 range), so a price object is created at the
 * moment billing is attached to a membership. Everything it does create is
 * `interval: 'month'` — there is no annual or prepaid shape anywhere.
 */
import 'dotenv/config';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database.types';
import { TIERS } from '../src/lib/constants';

const stripeKey = process.env.STRIPE_SECRET_KEY;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!stripeKey) {
  console.error('Missing STRIPE_SECRET_KEY. Fill in .env.local first.');
  process.exit(1);
}
if (!url || !serviceKey) {
  console.error('Missing Supabase credentials — stripe_refs cannot be written.');
  process.exit(1);
}

const stripe = new Stripe(stripeKey, { apiVersion: '2024-12-18.acacia' as Stripe.LatestApiVersion });
const db = createClient<Database>(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function putRef(key: string, stripeId: string, kind: string) {
  const { error } = await db.from('stripe_refs').upsert({ key, stripe_id: stripeId, kind }, { onConflict: 'key' });
  if (error) throw error;
  console.log(`  ✓ ${key.padEnd(24)} ${stripeId}`);
}

async function getRef(key: string): Promise<string | null> {
  const { data } = await db.from('stripe_refs').select('stripe_id').eq('key', key).maybeSingle();
  return data?.stripe_id ?? null;
}

async function upsertProduct(key: string, name: string, description: string) {
  const existing = await getRef(key);

  if (existing) {
    const product = await stripe.products.update(existing, { name, description });
    await putRef(key, product.id, 'product');
    return product.id;
  }

  const product = await stripe.products.create({
    name,
    description,
    metadata: { property_companion_key: key },
  });
  await putRef(key, product.id, 'product');
  return product.id;
}

async function upsertHstRate() {
  const key = 'tax_rate:hst';
  const existing = await getRef(key);

  if (existing) {
    // Percentages are immutable on a Stripe tax rate; only display fields can
    // change. If the rate itself ever moves, create a new one.
    const rate = await stripe.taxRates.retrieve(existing);
    if (rate.percentage !== 13) {
      console.warn(`  ! ${key} is ${rate.percentage}%, expected 13%. Create a new rate rather than editing this one.`);
    }
    await putRef(key, rate.id, 'tax_rate');
    return rate.id;
  }

  const rate = await stripe.taxRates.create({
    display_name: 'HST',
    description: 'Ontario HST',
    jurisdiction: 'CA-ON',
    percentage: 13,
    inclusive: false, // prices are quoted plus HST
    country: 'CA',
    state: 'ON',
  });
  await putRef(key, rate.id, 'tax_rate');
  return rate.id;
}

async function main() {
  const account = await stripe.accounts.retrieve();
  console.log(`Stripe account: ${account.id} (${account.settings?.dashboard?.display_name ?? 'unnamed'})`);
  if (account.default_currency && account.default_currency !== 'cad') {
    console.warn(`  ! Account default currency is ${account.default_currency.toUpperCase()}, not CAD.`);
  }

  console.log('\nProducts');
  for (const tier of TIERS) {
    await upsertProduct(
      `product:${tier.id}`,
      `${tier.name} membership`,
      `${tier.tagline}. Billed monthly, after the work — never a season ahead.`,
    );
  }
  await upsertProduct(
    'product:add_ons',
    'Add-on services',
    'Handyman jobs, junk runs, Christmas lights and other one-off work for members.',
  );

  console.log('\nTax');
  const hstId = await upsertHstRate();

  console.log('\nDone.');
  console.log(`\nPut this in your environment:\n  STRIPE_HST_TAX_RATE_ID=${hstId}\n`);
  console.log('No recurring prices were created — one is created per membership when billing is attached,');
  console.log('because founding rates differ per member. Every one of them is interval: month.');
}

main().catch((err) => {
  console.error('\nstripe-setup failed:', err);
  process.exit(1);
});
