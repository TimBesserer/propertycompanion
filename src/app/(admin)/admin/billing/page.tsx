import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/Button';
import { GenerateInvoicesButton } from '@/components/admin/GenerateInvoicesButton';
import { markInvoicePaid, voidInvoice } from '@/lib/actions/billing';
import { sendPaymentNudge } from '@/lib/actions/campaigns';
import { previousPeriodLabel } from '@/lib/billing/period';
import { formatCents } from '@/lib/money';
import { ADMIN_FEATURES } from '@/lib/constants';
import type { InvoiceStatus } from '@/types/domain';

export const metadata: Metadata = { title: 'Billing', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS_STYLES: Record<InvoiceStatus, string> = {
  draft: 'bg-line text-ink',
  sent: 'bg-amber-deep text-white',
  paid: 'bg-[#1f6b3f] text-white',
  void: 'bg-line text-slate',
};

/** The shared scoreboard both partners look at. Money in, money outstanding. */
export default async function AdminBillingPage() {
  await requireStaff();
  if (!ADMIN_FEATURES.billing) redirect('/admin');
  const supabase = await createClient();

  const [{ data: invoices }, { data: properties }, { data: memberships }] = await Promise.all([
    supabase.from('invoices').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('properties').select('id, address'),
    supabase.from('memberships').select('*'),
  ]);

  const addressById = new Map((properties ?? []).map((p) => [p.id, p.address]));
  const rows = invoices ?? [];

  const outstanding = rows.filter((i) => i.status === 'sent');
  const paid = rows.filter((i) => i.status === 'paid');
  const outstandingCents = outstanding.reduce((sum, i) => sum + i.total_cents, 0);
  const paidCents = paid.reduce((sum, i) => sum + i.total_cents, 0);

  const cardMembers = (memberships ?? []).filter((m) => m.billing_method === 'card' && m.status === 'active').length;
  const etransferMembers = (memberships ?? []).filter(
    (m) => m.billing_method === 'etransfer' && m.status === 'active',
  ).length;
  const unbilled = (memberships ?? []).filter((m) => m.status === 'active' && !m.billing_method).length;

  return (
    <div>
      <h1 className="text-3xl">Billing</h1>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Outstanding" value={formatCents(outstandingCents)} tone={outstanding.length ? 'amber' : 'plain'} />
        <Stat label="Collected" value={formatCents(paidCents)} />
        <Stat label="On card" value={String(cardMembers)} />
        <Stat label="On e-transfer" value={String(etransferMembers)} />
      </div>

      {unbilled > 0 ? (
        <p className="mt-5 rounded-card border-2 border-amber bg-amber-lt p-5 font-sans text-lg font-bold text-navy">
          {unbilled} active member{unbilled === 1 ? ' has' : 's have'} no billing method attached. Open their member
          page and set one up.
        </p>
      ) : null}

      <section className="mt-8 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">E-transfer invoices</h2>
        <p className="mt-2 text-slate">
          Run this in the first week of the month, for the month just finished. Card members are billed by Stripe
          automatically — they don’t appear here.
        </p>
        <div className="mt-4">
          <GenerateInvoicesButton defaultPeriod={previousPeriodLabel()} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl">Every invoice</h2>
        {rows.length === 0 ? (
          <p className="mt-3 rounded-card border border-line bg-white p-6">Nothing invoiced yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {rows.map((invoice) => {
              const status = invoice.status as InvoiceStatus;
              return (
                <li
                  key={invoice.id}
                  className="rounded-card border border-line bg-white p-5 sm:flex sm:items-center sm:justify-between sm:gap-4"
                >
                  <div>
                    <p className="font-sans text-lg font-bold text-navy">
                      {addressById.get(invoice.property_id) ?? 'Unknown property'}
                    </p>
                    <p className="text-slate">
                      {invoice.period_label} · {invoice.method === 'card' ? 'Card' : 'E-transfer'} ·{' '}
                      {formatCents(invoice.amount_cents)} + {formatCents(invoice.tax_cents)} HST
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 sm:mt-0">
                    <span className="font-sans text-xl font-bold text-navy">{formatCents(invoice.total_cents)}</span>
                    <span
                      className={`rounded-full px-3 py-1 font-sans text-[15px] font-bold uppercase ${STATUS_STYLES[status]}`}
                    >
                      {status}
                    </span>

                    {status === 'sent' ? (
                      <>
                        <form action={markInvoicePaid}>
                          <input type="hidden" name="invoiceId" value={invoice.id} />
                          <Button type="submit">Mark paid</Button>
                        </form>
                        {invoice.method === 'etransfer' ? (
                          <form action={sendPaymentNudge}>
                            <input type="hidden" name="invoiceId" value={invoice.id} />
                            <Button type="submit" variant="ghost">
                              Send a gentle reminder
                            </Button>
                          </form>
                        ) : null}
                        <form action={voidInvoice}>
                          <input type="hidden" name="invoiceId" value={invoice.id} />
                          <Button type="submit" variant="ghost">
                            Void
                          </Button>
                        </form>
                      </>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="mt-8 text-slate">
        Card payments land here through the Stripe webhook — this page never asks Stripe anything at request time. If a
        payment looks missing, check the webhook first (see <code>docs/runbook.md</code>), then{' '}
        <Link href="/admin/members" className="underline">
          the member
        </Link>
        .
      </p>
    </div>
  );
}

function Stat({ label, value, tone = 'plain' }: { label: string; value: string; tone?: 'plain' | 'amber' }) {
  return (
    <div className={`rounded-card border-2 p-5 ${tone === 'amber' ? 'border-amber bg-amber-lt' : 'border-line bg-white'}`}>
      <p className="font-sans text-[16px] uppercase tracking-wide text-slate">{label}</p>
      <p className="mt-1 font-sans text-2xl font-bold text-navy">{value}</p>
    </div>
  );
}
