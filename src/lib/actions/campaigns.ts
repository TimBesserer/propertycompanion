'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaff } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendCampaign } from '@/lib/notifications/campaigns';
import { paymentNudgeSms } from '@/lib/notifications/messages';
import { sendSms, toE164 } from '@/lib/sms/send';
import { logNotification, alreadySent } from '@/lib/notifications/log';
import { getEtransferEmail } from '@/lib/billing/receipts';
import { setSetting } from '@/lib/settings';
import { formatCents } from '@/lib/money';

export type CampaignActionState = { ok: boolean; message?: string };

export async function runCampaign(
  _prev: CampaignActionState | undefined,
  formData: FormData,
): Promise<CampaignActionState> {
  await assertStaff();

  const campaignId = z.enum(['review', 'referral', 'conversion']).parse(formData.get('campaignId'));
  const profileIds = formData.getAll('profileIds').map(String).filter(Boolean);

  if (profileIds.length === 0) return { ok: false, message: 'Tick at least one member first.' };

  const outcome = await sendCampaign(campaignId, profileIds);

  revalidatePath('/admin/campaigns');

  const parts = [`Sent ${outcome.sent}.`];
  if (outcome.skipped) parts.push(`Skipped ${outcome.skipped}.`);
  if (outcome.failed) parts.push(`${outcome.failed} failed.`);
  if (outcome.notes.length) parts.push(outcome.notes.join(' '));

  return { ok: outcome.failed === 0, message: parts.join(' ') };
}

/**
 * A single gentle reminder for an e-transfer invoice, and only when staff press
 * it. Nothing in this codebase chases anybody automatically.
 */
export async function sendPaymentNudge(formData: FormData): Promise<void> {
  await assertStaff();
  const invoiceId = z.string().uuid().parse(formData.get('invoiceId'));

  const db = createAdminClient();
  const { data: invoice } = await db.from('invoices').select('*').eq('id', invoiceId).maybeSingle();
  if (!invoice || invoice.status !== 'sent') return;

  const { data: property } = await db
    .from('properties')
    .select('address, owner_id')
    .eq('id', invoice.property_id)
    .maybeSingle();
  if (!property) return;

  const { data: owner } = await db.from('profiles').select('*').eq('id', property.owner_id).maybeSingle();
  if (!owner) return;

  const to = toE164(owner.phone);
  const dedupeKey = `payment_nudge:${invoice.id}:${owner.id}`;
  if (!to || owner.sms_opt_out || (await alreadySent(dedupeKey))) return;

  const body = paymentNudgeSms(invoice.period_label, formatCents(invoice.total_cents), await getEtransferEmail());
  const result = await sendSms({ to, body });

  await logNotification({
    property_id: invoice.property_id,
    profile_id: owner.id,
    kind: 'payment_nudge',
    channel: 'sms',
    status: result.error ? 'failed' : result.dryRun ? 'dry_run' : 'sent',
    recipient: to,
    provider_id: result.id,
    error: result.error ?? null,
    sent_at: result.error ? null : new Date().toISOString(),
    dedupe_key: dedupeKey,
    payload: { body },
  });

  revalidatePath('/admin/billing');
}

/** The review link and the hand-counted review total live in settings. */
export async function saveCampaignSettings(formData: FormData): Promise<void> {
  await assertStaff();
  const url = String(formData.get('google_review_url') ?? '').trim();
  const count = Number(formData.get('google_review_count') ?? 0);

  await setSetting('google_review_url', url);
  await setSetting('google_review_count', Number.isFinite(count) ? count : 0);

  revalidatePath('/admin/campaigns');
  revalidatePath('/admin');
}
