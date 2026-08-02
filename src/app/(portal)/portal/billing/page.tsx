import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getVisibleProperties, pickProperty, isFamily } from '@/lib/portal';
import { PropertySelector } from '@/components/portal/PropertySelector';
import { NoPropertyYet } from '@/components/portal/EmptyPortal';
import { CancelRequestForm } from '@/components/portal/CancelRequestForm';
import { UpdateCardButton } from '@/components/portal/UpdateCardButton';
import { getEtransferEmail } from '@/lib/billing/receipts';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { formatCents, formatMonthly } from '@/lib/money';
import { getTier, type TierId } from '@/lib/constants';
import type { InvoiceStatus } from '@/types/domain';

export const metadata: Metadata = { title: 'Billing', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'Being prepared',
  sent: 'Owing',
  paid: 'Paid',
  void: 'Cancelled',
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string; card?: string }>;
}) {
  const profile = await requireProfile();

  // Family members have no billing page — not in the nav, and not by URL either.
  if (isFamily(profile)) notFound();

  const { p, card } = await searchParams;
  const cardSaved = card === 'saved';
  const etransferEmail = await getEtransferEmail();
  const properties = await getVisibleProperties();
  const property = pickProperty(properties, p);
  if (!property) return <NoPropertyYet />;

  const supabase = await createClient();
  const [{ data: memberships }, { data: invoices }, { data: openCancels }] = await Promise.all([
    supabase.from('memberships').select('*').eq('property_id', property.id).limit(1),
    supabase
      .from('invoices')
      .select('*')
      .eq('property_id', property.id)
      .order('created_at', { ascending: false }),
    supabase.from('cancel_requests').select('id').eq('property_id', property.id).eq('status', 'open').limit(1),
  ]);

  const membership = memberships?.[0] ?? null;
  const tier = membership ? getTier(membership.tier as TierId) : null;
  const cancelPending = (openCancels?.length ?? 0) > 0;

  return (
    <div>
      <h1 className="text-3xl">Billing</h1>
      <p className="mt-2 text-lg text-slate">{property.address}</p>

      <div className="mt-6">
        <PropertySelector properties={properties} selectedId={property.id} basePath="/portal/billing" />
      </div>

      {membership && tier ? (
        <section className="rounded-card border border-line bg-white p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-2xl">{tier.name}</h2>
            {membership.is_founding ? (
              <span className="rounded-full bg-amber-deep px-3 py-1 font-sans text-[15px] font-bold uppercase text-white">
                Founding member
              </span>
            ) : null}
          </div>
          <p className="mt-2 font-sans text-xl font-bold text-navy">{formatMonthly(membership.monthly_price_cents)}</p>
          <p className="mt-3">
            {membership.billing_method === 'card'
              ? 'Paid by card, monthly, after the work.'
              : membership.billing_method === 'etransfer'
                ? 'Paid by e-transfer, monthly, after the work.'
                : 'We haven’t set up your payment method yet — we’ll sort that out on the phone.'}
          </p>
          <p className="mt-1 text-slate">Never a season ahead. You only ever pay for work already done.</p>

          {cardSaved ? (
            <p className="mt-4 rounded-card border-2 border-amber bg-amber-lt p-4 text-lg" role="status">
              That’s your card saved. Nothing has been charged — your first payment comes on the first of next month,
              for work already done.
            </p>
          ) : null}

          {membership.billing_method === 'card' && membership.stripe_customer_id ? (
            <div className="mt-5">
              <UpdateCardButton membershipId={membership.id} />
            </div>
          ) : null}

          {membership.billing_method === 'etransfer' ? (
            <div className="mt-5 rounded-card bg-amber-lt p-5">
              <h3 className="font-sans text-lg font-bold text-navy">How to pay</h3>
              <p className="mt-2">
                Send an e-transfer to <strong>{etransferEmail}</strong> for the amount on your invoice. No password or
                security question needed — it deposits automatically.
              </p>
              <p className="mt-2">We mark it received within a day, and you’ll get a receipt by email.</p>
              <p className="mt-2 text-slate">
                Rather pay by cheque or over the phone? <PhoneLink /> — that’s fine too.
              </p>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="rounded-card border border-line bg-white p-6">
          <h2 className="text-2xl">No membership on file yet</h2>
          <p className="mt-3">
            If you’ve spoken to us and this looks wrong, give us a ring and we’ll fix it — <PhoneLink />.
          </p>
        </section>
      )}

      {/* Invoices */}
      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Your invoices</h2>
        {invoices && invoices.length > 0 ? (
          <ul className="mt-4 divide-y divide-line">
            {invoices.map((invoice) => (
              <li key={invoice.id} className="flex flex-wrap items-baseline justify-between gap-2 py-4">
                <div>
                  <p className="font-sans text-lg font-bold text-navy">{invoice.period_label}</p>
                  <p className="text-slate">
                    {formatCents(invoice.amount_cents)} + {formatCents(invoice.tax_cents)} HST ·{' '}
                    {invoice.method === 'card' ? 'Card' : 'E-transfer'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-sans text-lg font-bold text-navy">{formatCents(invoice.total_cents)}</p>
                  <p className="text-slate">{STATUS_LABELS[invoice.status as InvoiceStatus] ?? invoice.status}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3">Nothing yet. Your first invoice comes in the first week of the month, after the work.</p>
        )}
      </section>

      {/* Stopping */}
      <section className="mt-6 rounded-card border-2 border-line bg-amber-lt p-6">
        <h2 className="text-2xl">Need to stop or pause?</h2>
        <p className="mt-3 text-lg">
          Then stop. You’ll pay for the month you’re in and nothing more — no exit fee, no notice period, no talking you
          out of it. We’d rather part on good terms.
        </p>

        {cancelPending ? (
          <p className="mt-4 rounded-card border-2 border-amber bg-white p-5 text-lg" role="status">
            We’ve got your request and we’ll call you to confirm. Nothing more for you to do.
          </p>
        ) : membership ? (
          <div className="mt-5">
            <CancelRequestForm membershipId={membership.id} />
          </div>
        ) : (
          <p className="mt-4 text-xl">
            <PhoneLink showHours />
          </p>
        )}
      </section>
    </div>
  );
}
