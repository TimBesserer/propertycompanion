'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { sendVisitReport } from '@/lib/notifications/visit-report';

export type VisitActionState = { ok: boolean; message?: string };

const idSchema = z.string().uuid();

/** Arrived on site. One tap. */
export async function startVisit(formData: FormData): Promise<void> {
  await assertStaff();
  const visitId = idSchema.parse(formData.get('visitId'));

  const supabase = await createClient();
  await supabase.from('visits').update({ status: 'in_progress' }).eq('id', visitId);

  revalidatePath(`/admin/visits/${visitId}`);
  revalidatePath('/admin/visits');
  revalidatePath('/admin/dispatch');
}

/** The note the client actually reads. Saved separately so it survives a retry. */
export async function saveVisitNote(formData: FormData): Promise<void> {
  await assertStaff();
  const visitId = idSchema.parse(formData.get('visitId'));
  const note = String(formData.get('client_visible_note') ?? '').slice(0, 2000);
  const techNotes = formData.get('tech_notes');

  const supabase = await createClient();
  await supabase
    .from('visits')
    .update({
      client_visible_note: note || null,
      ...(techNotes === null ? {} : { tech_notes: String(techNotes).slice(0, 2000) || null }),
    })
    .eq('id', visitId);

  revalidatePath(`/admin/visits/${visitId}`);
}

/**
 * Done → the report goes out. This is the moment the product actually
 * delivers, so it happens in the action (visible to whoever pressed the
 * button), not in a database trigger where a failure would be silent.
 */
export async function completeVisit(
  _prev: VisitActionState | undefined,
  formData: FormData,
): Promise<VisitActionState> {
  await assertStaff();
  const visitId = idSchema.parse(formData.get('visitId'));
  const note = String(formData.get('client_visible_note') ?? '').slice(0, 2000);

  const supabase = await createClient();
  const { error } = await supabase
    .from('visits')
    .update({
      status: 'done',
      completed_at: new Date().toISOString(),
      ...(note ? { client_visible_note: note } : {}),
    })
    .eq('id', visitId);

  if (error) return { ok: false, message: `Couldn’t mark it done: ${error.message}` };

  const { count } = await supabase
    .from('visit_photos')
    .select('id', { count: 'exact', head: true })
    .eq('visit_id', visitId);

  revalidatePath(`/admin/visits/${visitId}`);
  revalidatePath('/admin/visits');
  revalidatePath('/admin/dispatch');
  revalidatePath('/portal/visits');

  if (!count) {
    return {
      ok: true,
      message: 'Marked done — but there are no photos on it, so no report went out. Add a photo and it will send.',
    };
  }

  const outcome = await sendVisitReport(visitId);
  const parts = [`Done. Report sent to ${outcome.sent} ${outcome.sent === 1 ? 'person' : 'people'}.`];
  if (outcome.skipped) parts.push(`${outcome.skipped} had no way to receive it — give them a ring.`);
  if (outcome.failed) parts.push(`${outcome.failed} failed to send; check the notifications log.`);

  return { ok: true, message: parts.join(' ') };
}

/**
 * Skipped. Requires a reason, and **sends the client nothing** — an automated
 * "we didn't come" message is worse than a phone call from a person.
 */
export async function skipVisit(
  _prev: VisitActionState | undefined,
  formData: FormData,
): Promise<VisitActionState> {
  await assertStaff();
  const visitId = idSchema.parse(formData.get('visitId'));
  const reason = String(formData.get('skip_reason') ?? '').trim();

  if (reason.length < 3) {
    return { ok: false, message: 'Put a reason in — whoever picks up the phone tomorrow needs it.' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('visits')
    .update({ status: 'skipped', skip_reason: reason.slice(0, 2000) })
    .eq('id', visitId);

  if (error) return { ok: false, message: `Couldn’t save that: ${error.message}` };

  revalidatePath(`/admin/visits/${visitId}`);
  revalidatePath('/admin/visits');
  revalidatePath('/admin/dispatch');

  return { ok: true, message: 'Skipped. Nothing was sent to the client — call them.' };
}

/** Manual resend, for when a report bounced or a family member was added late. */
export async function resendVisitReport(formData: FormData): Promise<void> {
  await assertStaff();
  const visitId = idSchema.parse(formData.get('visitId'));
  await sendVisitReport(visitId);
  revalidatePath(`/admin/visits/${visitId}`);
}
