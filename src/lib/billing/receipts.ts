import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail, STAFF_NOTIFY_EMAIL } from '@/lib/email/send';
import { Receipt, receiptText } from '@/lib/email/templates/Receipt';
import { StaffNote } from '@/lib/email/templates/StaffNote';
import { getSetting } from '@/lib/settings';
import { BUSINESS } from '@/lib/constants';

/**
 * Plain server functions, deliberately **not** in a `'use server'` module.
 * Anything exported from an actions file becomes a callable endpoint, and
 * "send this invoice's receipt" is not something a browser should be able to
 * trigger with a guessed id.
 */

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

export async function sendReceipt(invoiceId: string): Promise<void> {
  const db = createAdminClient();
  const { data: invoice } = await db.from('invoices').select('*').eq('id', invoiceId).maybeSingle();
  if (!invoice) return;

  const { data: property } = await db
    .from('properties')
    .select('address, owner_id')
    .eq('id', invoice.property_id)
    .maybeSingle();
  if (!property) return;

  const { data: owner } = await db.from('profiles').select('*').eq('id', property.owner_id).maybeSingle();
  if (!owner?.email) return;

  const props = {
    firstName: owner.full_name?.trim().split(/\s+/)[0] ?? 'Hello',
    periodLabel: invoice.period_label,
    address: property.address,
    subtotalCents: invoice.amount_cents,
    taxCents: invoice.tax_cents,
    totalCents: invoice.total_cents,
    method: invoice.method as 'card' | 'etransfer',
    portalUrl: `${siteUrl()}/portal/billing`,
  };

  await sendEmail({
    to: owner.email,
    subject: `Paid — ${invoice.period_label}. Thank you.`,
    react: Receipt(props),
    text: receiptText(props),
  });
}

export async function notifyStaffPlain(subject: string, body: string): Promise<void> {
  try {
    await sendEmail({
      to: STAFF_NOTIFY_EMAIL,
      subject,
      react: StaffNote({ heading: subject, body }),
      text: body,
    });
  } catch (err) {
    console.error('[billing] staff notification failed', err);
  }
}

export async function getEtransferEmail(): Promise<string> {
  return (await getSetting<string>('etransfer_email')) || BUSINESS.etransferEmail;
}
