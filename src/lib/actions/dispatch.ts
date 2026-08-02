'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { assertStaff } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyDispatchStarted } from '@/lib/notifications/dispatch';

export type DispatchActionState = { ok: boolean; message?: string };

const newDispatchSchema = z.object({
  event_date: z.string().min(8),
  trigger_note: z.string().trim().max(300).optional(),
});

/**
 * The storm button.
 *
 * One press fans a dispatch event out to a `dispatched` snow visit for every
 * active **home** membership, ordered by `route_order`. Cottages are not on the
 * snow route unless somebody bought the winter driveway add-on, so they're
 * excluded here and handled as one-off visits.
 */
export async function createDispatch(
  _prev: DispatchActionState | undefined,
  formData: FormData,
): Promise<DispatchActionState> {
  await assertStaff();

  const parsed = newDispatchSchema.safeParse({
    event_date: formData.get('event_date'),
    trigger_note: formData.get('trigger_note') ?? undefined,
  });
  if (!parsed.success) return { ok: false, message: 'Give the storm a date and a note.' };

  const db = createAdminClient();

  const { data: event, error } = await db
    .from('dispatch_events')
    .insert({
      event_date: parsed.data.event_date,
      trigger_note: parsed.data.trigger_note || null,
      status: 'in_progress',
    })
    .select('id')
    .single();

  if (error || !event) return { ok: false, message: `Couldn’t start it: ${error?.message ?? 'unknown'}` };

  const { data: memberships } = await db
    .from('memberships')
    .select('property_id')
    .eq('status', 'active')
    .in('tier', ['seasons', 'seasons_plus']);

  const propertyIds = (memberships ?? []).map((m) => m.property_id);
  if (propertyIds.length === 0) {
    return { ok: false, message: 'No active home memberships — nothing to dispatch.' };
  }

  const { data: properties } = await db
    .from('properties')
    .select('id, route_order')
    .in('id', propertyIds)
    .eq('type', 'home');

  const ordered = (properties ?? []).sort((a, b) => (a.route_order ?? 999) - (b.route_order ?? 999));
  const scheduledFor = new Date().toISOString();

  const { error: visitError } = await db.from('visits').insert(
    ordered.map((property) => ({
      property_id: property.id,
      dispatch_event_id: event.id,
      visit_type: 'snow',
      status: 'dispatched',
      scheduled_for: scheduledFor,
    })),
  );

  if (visitError) return { ok: false, message: `Event created but visits failed: ${visitError.message}` };

  // "We're coming today" — SMS lands in prompt 09; this is the hook.
  await notifyDispatchStarted(event.id);

  revalidatePath('/admin');
  revalidatePath('/admin/dispatch');
  redirect(`/admin/dispatch/${event.id}`);
}

export async function closeDispatch(formData: FormData): Promise<void> {
  await assertStaff();
  const eventId = z.string().uuid().parse(formData.get('eventId'));

  const db = createAdminClient();
  await db.from('dispatch_events').update({ status: 'done' }).eq('id', eventId);

  revalidatePath('/admin');
  revalidatePath(`/admin/dispatch/${eventId}`);
}

/** Route order is the plow sequence. Editable in the field, one number at a time. */
export async function setRouteOrder(formData: FormData): Promise<void> {
  await assertStaff();
  const propertyId = z.string().uuid().parse(formData.get('propertyId'));
  const raw = formData.get('route_order');
  const order = raw === null || String(raw).trim() === '' ? null : Number(raw);

  const db = createAdminClient();
  await db.from('properties').update({ route_order: Number.isFinite(order) ? order : null }).eq('id', propertyId);

  revalidatePath('/admin/members');
  revalidatePath('/admin/dispatch');
}
