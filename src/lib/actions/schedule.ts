'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaff } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { visitLabel } from '@/lib/visit-labels';

export type ScheduleActionState = { ok: boolean; message?: string };

const VISIT_TYPES = [
  'mow',
  'fertilize',
  'leaf_cleanup',
  'eavestrough',
  'snow',
  'cottage_check',
  'handyman',
  'junk',
  'christmas_lights',
  'other',
] as const;

const bulkSchema = z.object({
  visit_type: z.enum(VISIT_TYPES),
  scheduled_for: z.string().min(8),
  audience: z.enum(['all', 'home', 'cottage', 'seasons_plus']),
});

/**
 * "Leaf cleanup for all home members, week of Oct 26." One visit per property,
 * never two: re-running with the same type and date is a no-op for properties
 * that already have that visit booked.
 */
export async function bulkCreateVisits(
  _prev: ScheduleActionState | undefined,
  formData: FormData,
): Promise<ScheduleActionState> {
  await assertStaff();

  const parsed = bulkSchema.safeParse({
    visit_type: formData.get('visit_type'),
    scheduled_for: formData.get('scheduled_for'),
    audience: formData.get('audience'),
  });
  if (!parsed.success) return { ok: false, message: 'Pick a job type, a date and who it is for.' };

  const { visit_type, scheduled_for, audience } = parsed.data;
  const db = createAdminClient();

  let query = db.from('memberships').select('property_id, tier').eq('status', 'active');
  if (audience === 'seasons_plus') query = query.eq('tier', 'seasons_plus');
  if (audience === 'home') query = query.in('tier', ['seasons', 'seasons_plus']);
  if (audience === 'cottage') query = query.eq('tier', 'cottage_watch');

  const { data: memberships } = await query;
  const propertyIds = (memberships ?? []).map((m) => m.property_id);
  if (propertyIds.length === 0) return { ok: false, message: 'Nobody matches that filter.' };

  // 09:00 Toronto ≈ 14:00 UTC — a working start, not midnight.
  const scheduledAt = new Date(`${scheduled_for}T14:00:00.000Z`).toISOString();

  const { data: existing } = await db
    .from('visits')
    .select('property_id')
    .in('property_id', propertyIds)
    .eq('visit_type', visit_type)
    .eq('scheduled_for', scheduledAt);

  const alreadyBooked = new Set((existing ?? []).map((v) => v.property_id));
  const toCreate = propertyIds.filter((id) => !alreadyBooked.has(id));

  if (toCreate.length === 0) {
    return { ok: true, message: 'Everyone in that group already has this booked. Nothing added.' };
  }

  const { error } = await db.from('visits').insert(
    toCreate.map((property_id) => ({
      property_id,
      visit_type,
      status: 'scheduled',
      scheduled_for: scheduledAt,
    })),
  );

  if (error) return { ok: false, message: `Couldn’t create them: ${error.message}` };

  revalidatePath('/admin/visits');
  revalidatePath('/admin');

  return {
    ok: true,
    message: `${visitLabel(visit_type)} booked for ${toCreate.length} propert${toCreate.length === 1 ? 'y' : 'ies'}${
      alreadyBooked.size ? `, ${alreadyBooked.size} already had one` : ''
    }.`,
  };
}

const singleSchema = z.object({
  property_id: z.string().uuid(),
  visit_type: z.enum(VISIT_TYPES),
  scheduled_for: z.string().min(8),
});

export async function createVisit(
  _prev: ScheduleActionState | undefined,
  formData: FormData,
): Promise<ScheduleActionState> {
  await assertStaff();

  const parsed = singleSchema.safeParse({
    property_id: formData.get('property_id'),
    visit_type: formData.get('visit_type'),
    scheduled_for: formData.get('scheduled_for'),
  });
  if (!parsed.success) return { ok: false, message: 'Pick a property, a job type and a date.' };

  const db = createAdminClient();
  const { error } = await db.from('visits').insert({
    property_id: parsed.data.property_id,
    visit_type: parsed.data.visit_type,
    status: 'scheduled',
    scheduled_for: new Date(`${parsed.data.scheduled_for}T14:00:00.000Z`).toISOString(),
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/visits');
  return { ok: true, message: `${visitLabel(parsed.data.visit_type)} booked.` };
}

/** Property notes get edited standing in the driveway that prompted the edit. */
export async function updatePropertyNotes(formData: FormData): Promise<void> {
  await assertStaff();
  const propertyId = z.string().uuid().parse(formData.get('propertyId'));

  const db = createAdminClient();
  await db
    .from('properties')
    .update({
      driveway_notes: String(formData.get('driveway_notes') ?? '').slice(0, 2000) || null,
      lawn_notes: String(formData.get('lawn_notes') ?? '').slice(0, 2000) || null,
      access_notes: String(formData.get('access_notes') ?? '').slice(0, 2000) || null,
    })
    .eq('id', propertyId);

  revalidatePath(`/admin/members/${propertyId}`);
}

const sizeBandSchema = z.object({
  propertyId: z.string().uuid(),
  size_band: z.enum(['standard', 'large', 'estate']),
});

/**
 * Fixing the band is a data correction, not a repricing. We never touch
 * monthly_price_cents here — a member's price does not move mid-season, and the
 * founding rate we shook hands on stands until somebody edits it deliberately.
 */
export async function updatePropertySizeBand(
  _prev: ScheduleActionState | undefined,
  formData: FormData,
): Promise<ScheduleActionState> {
  await assertStaff();

  const parsed = sizeBandSchema.safeParse({
    propertyId: formData.get('propertyId'),
    size_band: formData.get('size_band'),
  });
  if (!parsed.success) return { ok: false, message: 'Pick a band.' };

  const db = createAdminClient();
  const { data: before } = await db
    .from('properties')
    .select('size_band')
    .eq('id', parsed.data.propertyId)
    .maybeSingle();

  const { error } = await db
    .from('properties')
    .update({ size_band: parsed.data.size_band })
    .eq('id', parsed.data.propertyId);

  if (error) return { ok: false, message: `Couldn’t save the band: ${error.message}` };

  revalidatePath(`/admin/members/${parsed.data.propertyId}`);

  const changed = (before?.size_band ?? 'standard') !== parsed.data.size_band;
  return {
    ok: true,
    message: changed
      ? 'Band updated. The membership price didn’t change — edit it deliberately if it should.'
      : 'Band saved. Nothing changed.',
  };
}

const membershipSchema = z.object({
  membershipId: z.string().uuid(),
  tier: z.enum(['seasons', 'seasons_plus', 'cottage_watch']),
  monthly_price_dollars: z.coerce.number().min(1).max(2000),
  status: z.enum(['pending', 'active', 'paused', 'cancelled']),
});

export async function updateMembership(formData: FormData): Promise<void> {
  await assertStaff();
  const parsed = membershipSchema.parse({
    membershipId: formData.get('membershipId'),
    tier: formData.get('tier'),
    monthly_price_dollars: formData.get('monthly_price_dollars'),
    status: formData.get('status'),
  });

  const db = createAdminClient();
  await db
    .from('memberships')
    .update({
      tier: parsed.tier,
      monthly_price_cents: Math.round(parsed.monthly_price_dollars * 100),
      status: parsed.status,
      ...(parsed.status === 'cancelled' ? { ended_on: new Date().toISOString().slice(0, 10) } : {}),
    })
    .eq('id', parsed.membershipId);

  revalidatePath('/admin/members');
  revalidatePath('/admin/billing');
}

export async function resolveCancelRequest(formData: FormData): Promise<void> {
  await assertStaff();
  const requestId = z.string().uuid().parse(formData.get('requestId'));

  const db = createAdminClient();
  await db
    .from('cancel_requests')
    .update({ status: 'resolved', resolved_at: new Date().toISOString() })
    .eq('id', requestId);

  revalidatePath('/admin');
}
