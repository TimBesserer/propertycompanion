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

const memberFields = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(40),
  email: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || z.string().email().safeParse(v).success, 'Invalid email'),
  address: z.string().trim().min(4).max(300),
  area: z.enum(['soo', 'st_joseph']),
  property_type: z.enum(['home', 'cottage']),
  tier: z.enum(['seasons', 'seasons_plus', 'cottage_watch']),
  // Cottage Watch hides the picker, so an absent value means Standard.
  size_band: z.enum(['standard', 'large', 'estate']).default('standard'),
  monthly_price_dollars: z.coerce.number().min(1).max(2000),
});

const convertSchema = memberFields.extend({ leadId: z.string().uuid() });
const addClientSchema = memberFields.extend({ status: z.enum(['pending', 'active']).default('active') });

type MemberInput = z.infer<typeof memberFields>;
type CreatedMember = { ok: true; propertyId: string } | { ok: false; message: string };

/** Profile (reused when the email is already on file) + property + membership. */
async function createMemberRecords(
  supabase: Awaited<ReturnType<typeof createClient>>,
  input: MemberInput,
  status: 'pending' | 'active',
): Promise<CreatedMember> {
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
      size_band: input.tier === 'cottage_watch' ? 'standard' : input.size_band,
    })
    .select('id')
    .single();

  if (propertyError || !property) {
    return { ok: false, message: `Couldn’t create the property: ${propertyError?.message ?? 'unknown'}` };
  }

  const { error: membershipError } = await supabase.from('memberships').insert({
    property_id: property.id,
    tier: input.tier,
    monthly_price_cents: Math.round(input.monthly_price_dollars * 100),
    status,
    is_founding: true,
    ...(status === 'active' ? { started_on: new Date().toISOString().slice(0, 10) } : {}),
  });

  if (membershipError) {
    return { ok: false, message: `Couldn’t create the membership: ${membershipError.message}` };
  }

  return { ok: true, propertyId: property.id };
}

/**
 * Add a client directly, without a lead: someone signed up in person or over
 * the phone. Same records as converting a lead; active by default so visits can
 * be booked straight away. Nothing here touches Stripe.
 */
export async function addClient(_prev: AdminActionState | undefined, formData: FormData): Promise<AdminActionState> {
  await assertStaff();

  const parsed = addClientSchema.safeParse({
    full_name: formData.get('full_name'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? undefined,
    address: formData.get('address'),
    area: formData.get('area'),
    property_type: formData.get('property_type'),
    tier: formData.get('tier'),
    size_band: formData.get('size_band') ?? undefined,
    monthly_price_dollars: formData.get('monthly_price_dollars'),
    status: formData.get('status') ?? undefined,
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Please check the details.' };
  }

  const supabase = await createClient();
  const created = await createMemberRecords(supabase, parsed.data, parsed.data.status);
  if (!created.ok) return { ok: false, message: created.message };

  revalidatePath('/admin/members');
  revalidatePath('/admin');

  return { ok: true, message: `${parsed.data.full_name} added at ${parsed.data.address}.` };
}

/**
 * Lead → member. Creates the profile (phone-only is fine — plenty of our
 * clients have no email), the property, and a **pending** membership at the
 * quoted price. Billing is attached separately in prompt 07; nothing here
 * touches Stripe and nothing charges anybody.
 */
export async function convertLeadToMember(
  _prev: AdminActionState | undefined,
  formData: FormData,
): Promise<AdminActionState> {
  await assertStaff();

  const parsed = convertSchema.safeParse({
    leadId: formData.get('leadId'),
    full_name: formData.get('full_name'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? undefined,
    address: formData.get('address'),
    area: formData.get('area'),
    property_type: formData.get('property_type'),
    tier: formData.get('tier'),
    size_band: formData.get('size_band') ?? undefined,
    monthly_price_dollars: formData.get('monthly_price_dollars'),
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Please check the details.' };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const created = await createMemberRecords(supabase, input, 'pending');
  if (!created.ok) return { ok: false, message: created.message };
  const property = { id: created.propertyId };

  await supabase
    .from('leads')
    .update({ status: 'won', converted_property_id: property.id })
    .eq('id', input.leadId);

  revalidatePath('/admin/leads');
  revalidatePath('/admin/members');
  revalidatePath('/admin');

  return { ok: true, message: `${input.full_name} is now a pending member at ${input.address}.` };
}
