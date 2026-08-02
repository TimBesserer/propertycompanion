'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaff } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export type AddOnActionState = { ok: boolean; message?: string };

const createSchema = z.object({
  property_id: z.string().uuid(),
  job_type: z.enum(['handyman', 'junk', 'christmas_lights', 'gutter_guards', 'other']),
  description: z.string().trim().max(1000).optional(),
  hours: z.coerce.number().min(0).max(40).optional(),
  amount_dollars: z.coerce.number().min(0).max(10000),
  scheduled_for: z.string().optional(),
});

export async function createAddOnJob(
  _prev: AddOnActionState | undefined,
  formData: FormData,
): Promise<AddOnActionState> {
  await assertStaff();

  const parsed = createSchema.safeParse({
    property_id: formData.get('property_id'),
    job_type: formData.get('job_type'),
    description: formData.get('description') ?? undefined,
    hours: formData.get('hours') || undefined,
    amount_dollars: formData.get('amount_dollars'),
    scheduled_for: formData.get('scheduled_for') || undefined,
  });

  if (!parsed.success) return { ok: false, message: 'Check the member, the job type and the amount.' };

  const db = createAdminClient();
  const { error } = await db.from('add_on_jobs').insert({
    property_id: parsed.data.property_id,
    job_type: parsed.data.job_type,
    description: parsed.data.description || null,
    hours: parsed.data.hours ?? null,
    amount_cents: Math.round(parsed.data.amount_dollars * 100),
    status: 'requested',
    scheduled_for: parsed.data.scheduled_for || null,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/add-ons');
  return { ok: true, message: 'Logged. It invoices on their next monthly bill once it’s done.' };
}

export async function setAddOnStatus(formData: FormData): Promise<void> {
  await assertStaff();
  const jobId = z.string().uuid().parse(formData.get('jobId'));
  const status = z.enum(['requested', 'scheduled', 'done', 'invoiced']).parse(formData.get('status'));

  const db = createAdminClient();
  await db.from('add_on_jobs').update({ status }).eq('id', jobId);

  revalidatePath('/admin/add-ons');
}
