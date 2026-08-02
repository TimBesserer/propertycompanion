import { NextResponse, type NextRequest } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/email/send';
import { PaymentFailed, paymentFailedText } from '@/lib/email/templates/PaymentFailed';
import { sendReceipt, notifyStaffPlain, getEtransferEmail } from '@/lib/billing/receipts';
import { periodLabel } from '@/lib/billing/period';
import { formatCents } from '@/lib/money';

export const runtime = 'nodejs';
// Stripe signature verification needs the raw body, so nothing may cache this.
export const dynamic = 'force-dynamic';

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

/**
 * Stripe is the source of truth for payment state; the app only ever reads our
 * own tables. Every handler here is idempotent, and `stripe_events` makes a
 * replayed event a no-op.
 *
 * One rule that is deliberately absent: nothing in this file suspends anybody's
 * service. A failed payment emails a human and stops there.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET is not set');
    return NextResponse.json({ error: 'not configured' }, { status: 500 });
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'missing signature' }, { status: 400 });

  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    console.error('[stripe-webhook] bad signature', err);
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
  }

  const db = createAdminClient();

  // Idempotency: the insert fails on a replay, and we return 200 so Stripe
  // stops retrying something we've already done.
  const { error: dupe } = await db.from('stripe_events').insert({ id: event.id, type: event.type });
  if (dupe) return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case 'invoice.paid':
        await handleInvoicePaid(event.data.object);
        break;
      case 'invoice.payment_failed':
        await handleInvoiceFailed(event.data.object);
        break;
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
      case 'checkout.session.completed':
        await handleSetupCompleted(event.data.object);
        break;
      default:
        break;
    }
  } catch (err) {
    console.error(`[stripe-webhook] handler for ${event.type} failed`, err);
    // Let Stripe retry — but the event row is already written, so undo it.
    await db.from('stripe_events').delete().eq('id', event.id);
    return NextResponse.json({ error: 'handler failed' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

/* ------------------------------------------------------------------------ */

type InvoiceLike = Stripe.Invoice & { subscription?: string | Stripe.Subscription | null };

async function membershipForInvoice(invoice: InvoiceLike) {
  const db = createAdminClient();
  const subscriptionId =
    typeof invoice.subscription === 'string' ? invoice.subscription : (invoice.subscription?.id ?? null);

  if (subscriptionId) {
    const { data } = await db.from('memberships').select('*').eq('stripe_subscription_id', subscriptionId).maybeSingle();
    if (data) return data;
  }

  const customerId = typeof invoice.customer === 'string' ? invoice.customer : (invoice.customer?.id ?? null);
  if (customerId) {
    const { data } = await db.from('memberships').select('*').eq('stripe_customer_id', customerId).maybeSingle();
    if (data) return data;
  }
  return null;
}

function labelForInvoice(invoice: Stripe.Invoice): string {
  const seconds = invoice.period_start ?? invoice.created;
  return periodLabel(new Date(seconds * 1000));
}

async function upsertInvoiceRow(
  invoice: InvoiceLike,
  status: 'sent' | 'paid',
): Promise<{ propertyId: string; membershipId: string } | null> {
  const membership = await membershipForInvoice(invoice);
  if (!membership) {
    console.warn('[stripe-webhook] no membership matched invoice', invoice.id);
    return null;
  }

  const db = createAdminClient();
  const label = labelForInvoice(invoice);

  // Stripe's `subtotal` excludes tax; `tax` is the HST line; `total` is what
  // the member actually paid. We store all three so both rails look the same.
  const row = {
    membership_id: membership.id,
    property_id: membership.property_id,
    period_label: label,
    amount_cents: invoice.subtotal ?? 0,
    tax_cents: invoice.tax ?? 0,
    total_cents: invoice.total ?? 0,
    status,
    method: 'card' as const,
    stripe_invoice_id: invoice.id,
    paid_at: status === 'paid' ? new Date().toISOString() : null,
    line_items: (invoice.lines?.data ?? []).map((line) => ({
      description: line.description ?? label,
      amount_cents: line.amount ?? 0,
    })),
  };

  const { data: existing } = await db
    .from('invoices')
    .select('id')
    .eq('stripe_invoice_id', invoice.id ?? '')
    .maybeSingle();

  if (existing) {
    await db.from('invoices').update(row).eq('id', existing.id);
  } else {
    await db.from('invoices').insert(row);
  }

  return { propertyId: membership.property_id, membershipId: membership.id };
}

async function handleInvoicePaid(invoice: InvoiceLike) {
  const result = await upsertInvoiceRow(invoice, 'paid');
  if (!result) return;

  const db = createAdminClient();
  const { data: row } = await db
    .from('invoices')
    .select('id')
    .eq('stripe_invoice_id', invoice.id ?? '')
    .maybeSingle();

  if (row) await sendReceipt(row.id);
}

async function handleInvoiceFailed(invoice: InvoiceLike) {
  const result = await upsertInvoiceRow(invoice, 'sent');
  const db = createAdminClient();

  const { data: property } = result
    ? await db.from('properties').select('address, owner_id').eq('id', result.propertyId).maybeSingle()
    : { data: null };

  const { data: owner } = property
    ? await db.from('profiles').select('*').eq('id', property.owner_id).maybeSingle()
    : { data: null };

  const label = labelForInvoice(invoice);
  const total = invoice.total ?? 0;

  // Staff first — somebody should know before the member calls.
  await notifyStaffPlain(
    `Card declined — ${property?.address ?? 'unknown property'}`,
    [
      `${owner?.full_name ?? 'A member'}'s card was declined for ${label} (${formatCents(total)}).`,
      `Phone: ${owner?.phone ?? 'not on file'}`,
      '',
      'Service continues. Nothing has been suspended and nothing should be.',
      'Give them a ring in a day or two if the card is not updated.',
    ].join('\n'),
  );

  if (owner?.email) {
    const props = {
      firstName: owner.full_name?.trim().split(/\s+/)[0] ?? 'Hello',
      periodLabel: label,
      totalCents: total,
      updateUrl: `${siteUrl()}/portal/billing`,
      etransferEmail: await getEtransferEmail(),
    };

    await sendEmail({
      to: owner.email,
      subject: 'Your card didn’t go through — no rush',
      react: PaymentFailed(props),
      text: paymentFailedText(props),
    });
  }
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const db = createAdminClient();

  // Deliberately narrow: we sync a *cancellation*, and nothing else.
  // `past_due` and `unpaid` do NOT pause a membership — that's a phone call
  // and a human decision, never an automatic one.
  if (subscription.status === 'canceled') {
    await db
      .from('memberships')
      .update({ status: 'cancelled', ended_on: new Date().toISOString().slice(0, 10) })
      .eq('stripe_subscription_id', subscription.id);
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const db = createAdminClient();
  await db
    .from('memberships')
    .update({ status: 'cancelled', ended_on: new Date().toISOString().slice(0, 10) })
    .eq('stripe_subscription_id', subscription.id);

  await notifyStaffPlain(
    'A subscription ended in Stripe',
    `Subscription ${subscription.id} is gone. The membership is marked cancelled — check it was intentional.`,
  );
}

/**
 * The member (or their daughter) finished the hosted card-setup link. Make
 * that card the default for future invoices — without this the subscription
 * would have nothing to charge on the 1st.
 */
async function handleSetupCompleted(session: Stripe.Checkout.Session) {
  if (session.mode !== 'setup') return;

  const stripe = getStripe();
  const setupIntentId = typeof session.setup_intent === 'string' ? session.setup_intent : session.setup_intent?.id;
  const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id;
  if (!setupIntentId || !customerId) return;

  const setupIntent = await stripe.setupIntents.retrieve(setupIntentId);
  const paymentMethod =
    typeof setupIntent.payment_method === 'string' ? setupIntent.payment_method : setupIntent.payment_method?.id;
  if (!paymentMethod) return;

  await stripe.customers.update(customerId, {
    invoice_settings: { default_payment_method: paymentMethod },
  });

  const db = createAdminClient();
  const { data: membership } = await db
    .from('memberships')
    .select('id, stripe_subscription_id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();

  if (membership?.stripe_subscription_id) {
    await stripe.subscriptions.update(membership.stripe_subscription_id, {
      default_payment_method: paymentMethod,
    });
  }
}
