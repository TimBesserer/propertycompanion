'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { setSetting } from '@/lib/settings';

export type AdminActionState = { ok: boolean; message?: string };

const statusSchema = z.object({
  leadId: z.string().uuid(),
  status: z.enum(['new', 'contacted', 'quoted', 'won', 'lost']),
});

export async function setLeadStatus(formData: FormData): Promise<void> {
  await assertStaff();
  const parsed = statusSchema.parse({
    leadId: formData.get('leadId'),
    status: formData.get('status'),
  });

  const supabase = await createClient();
  await supabase.from('leads').update({ status: parsed.status }).eq('id', parsed.leadId);
  revalidatePath('/admin/leads');
  revalidatePath('/admin');
}

export async function setLeadNotes(formData: FormData): Promise<void> {
  await assertStaff();
  const leadId = z.string().uuid().parse(formData.get('leadId'));
  const notes = z.string().max(4000).parse(formData.get('notes') ?? '');

  const supabase = await createClient();
  await supabase.from('leads').update({ notes: notes || null }).eq('id', leadId);
  revalidatePath('/admin/leads');
}

export async function setWaitlistMode(formData: FormData): Promise<void> {
  await assertStaff();
  const enabled = String(formData.get('enabled')) === 'true';
  await setSetting('waitlist_mode', enabled);
  revalidatePath('/admin/leads');
  revalidatePath('/reserve');
}

const clientFields = z.object({
  full_name: z.string().trim().min(2, 'Add the client’s name.').max(120),
  phone: z.string().trim().min(7, 'Add a phone number.').max(40),
  email: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || z.string().email().safeParse(v).success, 'That email doesn’t look right.'),
  address: z.string().trim().min(4, 'Add the property address.').max(300),
  area: z.enum(['soo', 'st_joseph']),
  property_type: z.enum(['home', 'cottage']),
  // Free form: "weekly visit starting Jan 5", "every two weeks", anything.
  service_notes: z.string().trim().max(2000).optional(),
});

const convertSchema = clientFields.extend({ leadId: z.string().uuid() });

type ClientInput = z.infer<typeof clientFields>;
type CreatedClient = { ok: true; propertyId: string } | { ok: false; message: string };

function readClientFields(formData: FormData) {
  return {
    full_name: formData.get('full_name'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? undefined,
    address: formData.get('address'),
    area: formData.get('area'),
    property_type: formData.get('property_type'),
    service_notes: formData.get('service_notes') ?? undefined,
  };
}

/**
 * A client is a person plus a property. No tier, no rate, no membership row:
 * what gets offered and at what price is still being worked out (2026-12-22),
 * so that lives in the service notes for now.
 */
async function createClientRecords(
  supabase: Awaited<ReturnType<typeof createClient>>,
  input: ClientInput,
): Promise<CreatedClient> {
  // Reuse a profile if this email is already on file — the auth trigger will
  // adopt the row when they first sign in.
  let profileId: string | null = null;
  if (input.email) {
    // Escape LIKE metacharacters — `_` is legal in an email local part and an
    // unescaped ILIKE would match somebody else's profile.
    const pattern = input.email.trim().replace(/[\\%_]/g, '\\$&');
    const { data: existing } = await supabase.from('profiles').select('id').ilike('email', pattern).maybeSingle();
    profileId = existing?.id ?? null;
  }

  if (!profileId) {
    const { data: profile, error } = await supabase
      .from('profiles')
      .insert({
        role: 'client',
        full_name: input.full_name,
        phone: input.phone,
        email: input.email ?? null,
        contact_pref: 'text',
      })
      .select('id')
      .single();
    if (error || !profile) return { ok: false, message: `Couldn’t create the client: ${error?.message ?? 'unknown'}` };
    profileId = profile.id;
  }

  const { data: property, error: propertyError } = await supabase
    .from('properties')
    .insert({
      owner_id: profileId,
      address: input.address,
      city: input.area === 'soo' ? 'Sault Ste. Marie' : null,
      area: input.area,
      type: input.property_type,
      service_notes: input.service_notes || null,
    })
    .select('id')
    .single();

  if (propertyError || !property) {
    return { ok: false, message: `Couldn’t create the property: ${propertyError?.message ?? 'unknown'}` };
  }

  return { ok: true, propertyId: property.id };
}

/** Add a client directly: someone who signed up in person or over the phone. */
export async function addClient(_prev: AdminActionState | undefined, formData: FormData): Promise<AdminActionState> {
  await assertStaff();

  const parsed = clientFields.safeParse(readClientFields(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Please check the details.' };
  }

  const supabase = await createClient();
  const created = await createClientRecords(supabase, parsed.data);
  if (!created.ok) return { ok: false, message: created.message };

  revalidatePath('/admin/members');
  revalidatePath('/admin/visits');
  revalidatePath('/admin');

  return { ok: true, message: `${parsed.data.full_name} added at ${parsed.data.address}.` };
}

/** Lead → client. Same records as adding a client by hand, then the lead is marked won. */
export async function convertLeadToMember(
  _prev: AdminActionState | undefined,
  formData: FormData,
): Promise<AdminActionState> {
  await assertStaff();

  const parsed = convertSchema.safeParse({ ...readClientFields(formData), leadId: formData.get('leadId') });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Please check the details.' };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const created = await createClientRecords(supabase, input);
  if (!created.ok) return { ok: false, message: created.message };
  const property = { id: created.propertyId };

  await supabase
    .from('leads')
    .update({ status: 'won', converted_property_id: property.id })
    .eq('id', input.leadId);

  revalidatePath('/admin/leads');
  revalidatePath('/admin/members');
  revalidatePath('/admin/visits');
  revalidatePath('/admin');

  return { ok: true, message: `${input.full_name} is now a client at ${input.address}.` };
}
