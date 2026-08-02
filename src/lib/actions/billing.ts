'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type Stripe from 'stripe';
import { assertStaff, requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripe, CURRENCY } from '@/lib/stripe';
import { getHstTaxRateId, getStripeRef, type StripeRefKey } from '@/lib/billing/refs';
import { firstOfNextMonthUnix, periodLabel } from '@/lib/billing/period';
import { breakdown, taxEnabled, formatCents } from '@/lib/money';
import { sendEmail } from '@/lib/email/send';
import { StaffNote } from '@/lib/email/templates/StaffNote';
import { sendReceipt } from '@/lib/billing/receipts';
import { BUSINESS } from '@/lib/constants';
import type { TierId } from '@/lib/constants';

export type BillingActionState = { ok: boolean; message?: string };

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

const idSchema = z.string().uuid();

/* ------------------------------------------------------------------------ */
/* Attaching billing to a membership                                        */
/* ------------------------------------------------------------------------ */

/**
 * Card path.
 *
 * The subscription is created with `billing_cycle_anchor` on the **first of
 * next month** and `proration_behavior: 'none'`, which is the mechanical
 * guarantee that nobody is ever charged before the work happens. The price
 * object is created here, per membership, because founding rates differ per
 * member — and it is always `interval: 'month'`.
 *
 * The card itself is collected by a Stripe-hosted Checkout link in **setup**
 * mode, emailed to the member, so the daughter in Toronto can complete it.
 */
export async function attachCardBilling(
  _prev: BillingActionState | undefined,
  formData: FormData,
): Promise<BillingActionState> {
  await assertStaff();
  const membershipId = idSchema.parse(formData.get('membershipId'));

  const db = createAdminClient();
  const { data: membership } = await db.from('memberships').select('*').eq('id', membershipId).maybeSingle();
  if (!membership) return { ok: false, message: 'Membership not found.' };

  const { data: property } = await db
    .from('properties')
    .select('id, address, owner_id')
    .eq('id', membership.property_id)
    .maybeSingle();
  if (!property) return { ok: false, message: 'Property not found.' };

  const { data: owner } = await db.from('profiles').select('*').eq('id', property.owner_id).maybeSingle();
  if (!owner?.email) {
    return {
      ok: false,
      message: 'This client has no email on file. Add one first, or put them on the e-transfer rail.',
    };
  }

  try {
    const stripe = getStripe();
    const productId = await getStripeRef(`product:${membership.tier as TierId}` as StripeRefKey);
    if (!productId) return { ok: false, message: 'Run scripts/stripe-setup.ts first — no product found.' };

    const hstRateId = taxEnabled() ? await getHstTaxRateId() : null;
    if (taxEnabled() && !hstRateId) {
      return { ok: false, message: 'No HST tax rate configured. Run scripts/stripe-setup.ts.' };
    }

    // Customer
    let customerId = membership.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: owner.email,
        name: owner.full_name ?? undefined,
        phone: owner.phone ?? undefined,
        address: { line1: property.address, country: 'CA', state: 'ON' },
        metadata: { property_id: property.id, membership_id: membership.id },
      });
      customerId = customer.id;
    }

    // Monthly price for this member's rate. Monthly, always.
    const price = await stripe.prices.create({
      currency: CURRENCY,
      unit_amount: membership.monthly_price_cents,
      recurring: { interval: 'month' },
      product: productId,
      nickname: `${property.address} — ${formatCents(membership.monthly_price_cents)}/month`,
      metadata: { membership_id: membership.id },
    });

    let subscriptionId = membership.stripe_subscription_id;
    if (!subscriptionId) {
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: price.id, ...(hstRateId ? { tax_rates: [hstRateId] } : {}) }],
        billing_cycle_anchor: firstOfNextMonthUnix(),
        proration_behavior: 'none',
        collection_method: 'charge_automatically',
        metadata: { membership_id: membership.id, property_id: property.id },
      });
      subscriptionId = subscription.id;
    }

    await db
      .from('memberships')
      .update({
        billing_method: 'card',
        stripe_customer_id: customerId,
        stripe_subscription_id: subscriptionId,
        status: membership.status === 'pending' ? 'active' : membership.status,
        started_on: membership.started_on ?? new Date().toISOString().slice(0, 10),
      })
      .eq('id', membership.id);

    const link = await createSetupLink(stripe, customerId, membership.id);
    await emailSetupLink(owner.email, owner.full_name, property.address, link);

    revalidatePath('/admin/billing');
    revalidatePath(`/admin/members/${property.id}`);

    return {
      ok: true,
      message: `Card billing set up. First invoice is the 1st of next month. A card-setup link has been emailed to ${owner.email}.`,
    };
  } catch (err) {
    return { ok: false, message: `Stripe said no: ${err instanceof Error ? err.message : 'unknown error'}` };
  }
}

/** E-transfer path — no Stripe objects at all. The common senior arrangement. */
export async function attachEtransferBilling(
  _prev: BillingActionState | undefined,
  formData: FormData,
): Promise<BillingActionState> {
  await assertStaff();
  const membershipId = idSchema.parse(formData.get('membershipId'));

  const supabase = await createClient();
  const { error } = await supabase
    .from('memberships')
    .update({
      billing_method: 'etransfer',
      status: 'active',
      started_on: new Date().toISOString().slice(0, 10),
    })
    .eq('id', membershipId);

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/billing');
  return { ok: true, message: 'On the e-transfer rail. Generate their invoice at the start of each month.' };
}

/** Resend the card-setup link — the daughter deleted the email, it happens. */
export async function resendSetupLink(formData: FormData): Promise<void> {
  await assertStaff();
  const membershipId = idSchema.parse(formData.get('membershipId'));

  const db = createAdminClient();
  const { data: membership } = await db.from('memberships').select('*').eq('id', membershipId).maybeSingle();
  if (!membership?.stripe_customer_id) return;

  const { data: property } = await db
    .from('properties')
    .select('address, owner_id')
    .eq('id', membership.property_id)
    .maybeSingle();
  if (!property) return;

  const { data: owner } = await db.from('profiles').select('*').eq('id', property.owner_id).maybeSingle();
  if (!owner?.email) return;

  const stripe = getStripe();
  const link = await createSetupLink(stripe, membership.stripe_customer_id, membership.id);
  await emailSetupLink(owner.email, owner.full_name, property.address, link);

  revalidatePath('/admin/billing');
}

async function createSetupLink(stripe: Stripe, customerId: string, membershipId: string): Promise<string> {
  const session = await stripe.checkout.sessions.create({
    mode: 'setup',
    customer: customerId,
    currency: CURRENCY,
    success_url: `${siteUrl()}/portal/billing?card=saved`,
    cancel_url: `${siteUrl()}/portal/billing`,
    metadata: { membership_id: membershipId },
  });
  return session.url ?? `${siteUrl()}/portal/billing`;
}

async function emailSetupLink(email: string, name: string | null, address: string, link: string) {
  const body = [
    `${name ? `${name}, ` : ''}here’s the link to put a card on file for ${address}.`,
    '',
    'Nothing is charged today. Your first payment comes on the first of next month, for work already done.',
    '',
    link,
    '',
    `Rather do it on the phone, or send an e-transfer instead? Call us at ${BUSINESS.phone} — either is fine.`,
  ].join('\n');

  await sendEmail({
    to: email,
    subject: `Put a card on file for ${address}`,
    react: StaffNote({ heading: 'Set up your monthly payment', body }),
    text: body,
  });
}

/** Client-facing: manage the card themselves through Stripe's billing portal. */
export async function openBillingPortal(formData: FormData): Promise<BillingActionState> {
  const profile = await requireProfile();
  const membershipId = idSchema.parse(formData.get('membershipId'));

  const supabase = await createClient();
  // RLS: this only returns a membership on a property the caller owns.
  const { data: membership } = await supabase
    .from('memberships')
    .select('stripe_customer_id')
    .eq('id', membershipId)
    .maybeSingle();

  if (!membership?.stripe_customer_id) {
    return { ok: false, message: `Give us a ring and we’ll sort it out — ${BUSINESS.phone}.` };
  }

  try {
    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: membership.stripe_customer_id,
      return_url: `${siteUrl()}/portal/billing`,
    });
    return { ok: true, message: session.url };
  } catch {
    console.error('[billing] portal session failed for profile', profile.id);
    return { ok: false, message: `We couldn’t open that just now. Call us at ${BUSINESS.phone}.` };
  }
}

/* ------------------------------------------------------------------------ */
/* The e-transfer rail                                                      */
/* ------------------------------------------------------------------------ */

/**
 * "Generate this month's e-transfer invoices." One invoice per active
 * e-transfer membership, for the month just worked, with the HST line spelled
 * out. Idempotent per (property, period).
 */
export async function generateEtransferInvoices(
  _prev: BillingActionState | undefined,
  formData: FormData,
): Promise<BillingActionState> {
  await assertStaff();
  const label = String(formData.get('periodLabel') ?? '').trim() || periodLabel();

  const db = createAdminClient();
  const { data: memberships } = await db
    .from('memberships')
    .select('*')
    .eq('billing_method', 'etransfer')
    .eq('status', 'active');

  if (!memberships || memberships.length === 0) {
    return { ok: true, message: 'No active e-transfer members — nothing to generate.' };
  }

  let created = 0;
  let skipped = 0;

  for (const membership of memberships) {
    const { data: existing } = await db
      .from('invoices')
      .select('id')
      .eq('property_id', membership.property_id)
      .eq('period_label', label)
      .maybeSingle();

    if (existing) {
      skipped += 1;
      continue;
    }

    // Any add-on work done but not yet invoiced rides on this month's invoice.
    const { data: addOns } = await db
      .from('add_on_jobs')
      .select('*')
      .eq('property_id', membership.property_id)
      .eq('status', 'done')
      .is('invoice_id', null);

    const lineItems = [
      { description: `${label} membership`, amount_cents: membership.monthly_price_cents },
      ...(addOns ?? []).map((job) => ({
        description: job.description || `${job.job_type} work`,
        amount_cents: job.amount_cents,
      })),
    ];

    const subtotal = lineItems.reduce((sum, line) => sum + line.amount_cents, 0);
    const totals = breakdown(subtotal);

    const { data: invoice, error } = await db
      .from('invoices')
      .insert({
        membership_id: membership.id,
        property_id: membership.property_id,
        period_label: label,
        amount_cents: totals.subtotalCents,
        tax_cents: totals.taxCents,
        total_cents: totals.totalCents,
        status: 'sent',
        method: 'etransfer',
        line_items: lineItems,
      })
      .select('id')
      .single();

    if (error || !invoice) continue;

    if (addOns?.length) {
      await db
        .from('add_on_jobs')
        .update({ status: 'invoiced', invoice_id: invoice.id })
        .in(
          'id',
          addOns.map((j) => j.id),
        );
    }

    created += 1;
  }

  revalidatePath('/admin/billing');
  revalidatePath('/portal/billing');

  return {
    ok: true,
    message: `${label}: ${created} invoice${created === 1 ? '' : 's'} created${skipped ? `, ${skipped} already existed` : ''}.`,
  };
}

/** The e-transfer landed. One tap, then the member gets a receipt. */
export async function markInvoicePaid(formData: FormData): Promise<void> {
  await assertStaff();
  const invoiceId = idSchema.parse(formData.get('invoiceId'));

  const db = createAdminClient();
  const { data: invoice } = await db
    .from('invoices')
    .update({ status: 'paid', paid_at: new Date().toISOString() })
    .eq('id', invoiceId)
    .select('*')
    .single();

  if (invoice) await sendReceipt(invoice.id);

  revalidatePath('/admin/billing');
  revalidatePath('/portal/billing');
}

export async function voidInvoice(formData: FormData): Promise<void> {
  await assertStaff();
  const invoiceId = idSchema.parse(formData.get('invoiceId'));

  const db = createAdminClient();
  await db.from('invoices').update({ status: 'void' }).eq('id', invoiceId);

  revalidatePath('/admin/billing');
  revalidatePath('/portal/billing');
}

/* ------------------------------------------------------------------------ */
/* Add-on jobs                                                              */
/* ------------------------------------------------------------------------ */

/**
 * Invoice an add-on job.
 *
 * Card members: a **pending invoice item** on the customer, which Stripe adds
 * to their next monthly invoice. Documented choice — no separate immediate
 * charge, so a member never gets a surprise mid-month debit.
 *
 * E-transfer members: the job is left `done` and picked up as a line on the
 * next generated monthly invoice (see `generateEtransferInvoices`).
 */
export async function invoiceAddOnJob(
  _prev: BillingActionState | undefined,
  formData: FormData,
): Promise<BillingActionState> {
  await assertStaff();
  const jobId = idSchema.parse(formData.get('jobId'));

  const db = createAdminClient();
  const { data: job } = await db.from('add_on_jobs').select('*').eq('id', jobId).maybeSingle();
  if (!job) return { ok: false, message: 'Job not found.' };
  if (job.invoice_id) return { ok: false, message: 'That job is already on an invoice.' };

  const { data: membership } = await db
    .from('memberships')
    .select('*')
    .eq('property_id', job.property_id)
    .maybeSingle();

  if (!membership) return { ok: false, message: 'No membership on that property — invoice it by hand.' };

  if (membership.billing_method === 'card' && membership.stripe_customer_id) {
    try {
      const stripe = getStripe();
      const hstRateId = taxEnabled() ? await getHstTaxRateId() : null;
      await stripe.invoiceItems.create({
        customer: membership.stripe_customer_id,
        currency: CURRENCY,
        amount: job.amount_cents,
        description: job.description || `${job.job_type} work`,
        ...(hstRateId ? { tax_rates: [hstRateId] } : {}),
        metadata: { add_on_job_id: job.id },
      });

      await db.from('add_on_jobs').update({ status: 'invoiced' }).eq('id', job.id);
      revalidatePath('/admin/add-ons');
      revalidatePath('/admin/billing');

      return { ok: true, message: 'Added to their next monthly invoice. Nothing is charged today.' };
    } catch (err) {
      return { ok: false, message: `Stripe said no: ${err instanceof Error ? err.message : 'unknown error'}` };
    }
  }

  await db.from('add_on_jobs').update({ status: 'done' }).eq('id', job.id);
  revalidatePath('/admin/add-ons');
  return {
    ok: true,
    message: 'Queued for their next e-transfer invoice — it appears as a line when you generate the month.',
  };
}
