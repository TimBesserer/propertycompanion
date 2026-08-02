'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { sendEmail, STAFF_NOTIFY_EMAIL } from '@/lib/email/send';
import { FamilyInvite, familyInviteText } from '@/lib/email/templates/FamilyInvite';
import { StaffNote } from '@/lib/email/templates/StaffNote';
import { BUSINESS } from '@/lib/constants';
import { isFamily } from '@/lib/portal';

export type PortalActionState = { ok: boolean; message?: string };

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

/* ------------------------------------------------------------------------ */
/* Cancelling — no dark patterns. One button, staff see it, we call them.    */
/* ------------------------------------------------------------------------ */

export async function requestCancellation(
  _prev: PortalActionState | undefined,
  formData: FormData,
): Promise<PortalActionState> {
  const profile = await requireProfile();
  if (isFamily(profile)) return { ok: false, message: 'Only the member can change the membership.' };

  const membershipId = z.string().uuid().safeParse(formData.get('membershipId'));
  if (!membershipId.success) return { ok: false, message: 'We couldn’t find that membership.' };

  const reason = String(formData.get('reason') ?? '').slice(0, 2000) || null;

  const supabase = await createClient();
  const { data: membership } = await supabase
    .from('memberships')
    .select('id, property_id')
    .eq('id', membershipId.data)
    .maybeSingle();

  if (!membership) return { ok: false, message: 'We couldn’t find that membership.' };

  const { error } = await supabase.from('cancel_requests').insert({
    membership_id: membership.id,
    property_id: membership.property_id,
    profile_id: profile.id,
    reason,
  });

  if (error) {
    return {
      ok: false,
      message: `We couldn’t record that. Please call us at ${BUSINESS.phone} — we’ll stop the membership the moment you ask, on the phone or here.`,
    };
  }

  const { data: property } = await supabase
    .from('properties')
    .select('address')
    .eq('id', membership.property_id)
    .maybeSingle();

  await notifyStaff(
    `Cancellation request — ${profile.full_name ?? profile.email ?? 'a member'}`,
    [
      `${profile.full_name ?? 'A member'} has asked to stop their membership.`,
      `Property: ${property?.address ?? 'unknown'}`,
      `Phone: ${profile.phone ?? 'not on file'}`,
      reason ? `Reason given: ${reason}` : 'No reason given.',
      '',
      'Call them. Do not try to talk them out of it — confirm the last month and thank them.',
    ].join('\n'),
  );

  revalidatePath('/portal/billing');
  return {
    ok: true,
    message:
      'Thank you — that’s gone straight to us. We’ll call you to confirm the last month, and there’s nothing else you need to do.',
  };
}

/* ------------------------------------------------------------------------ */
/* Family sharing — the client's opt-in is what creates access.             */
/* ------------------------------------------------------------------------ */

const inviteSchema = z.object({
  propertyId: z.string().uuid(),
  email: z.string().trim().email('That doesn’t look like an email address.'),
  name: z.string().trim().max(120).optional(),
});

export async function inviteFamilyMember(
  _prev: PortalActionState | undefined,
  formData: FormData,
): Promise<PortalActionState> {
  const profile = await requireProfile();
  if (isFamily(profile)) return { ok: false, message: 'Only the member can share their property.' };

  const parsed = inviteSchema.safeParse({
    propertyId: formData.get('propertyId'),
    email: formData.get('email'),
    name: formData.get('name') ?? undefined,
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Please check that email address.' };
  }

  const supabase = await createClient();
  const { data: property } = await supabase
    .from('properties')
    .select('id, address')
    .eq('id', parsed.data.propertyId)
    .maybeSingle();

  if (!property) return { ok: false, message: 'We couldn’t find that property.' };

  // RLS enforces that this client owns the property.
  const { error } = await supabase.from('family_links').insert({
    client_id: profile.id,
    property_id: property.id,
    invite_email: parsed.data.email.toLowerCase(),
    invited_name: parsed.data.name || null,
    status: 'invited',
  });

  if (error) {
    return { ok: false, message: `We couldn’t send that invitation. Please call us at ${BUSINESS.phone}.` };
  }

  const loginUrl = `${siteUrl()}/login?next=%2Fportal`;
  const props = {
    clientName: profile.full_name ?? 'A Property Companion member',
    address: property.address,
    loginUrl,
  };

  await sendEmail({
    to: parsed.data.email,
    subject: `${props.clientName} wants you to see the visit reports for ${property.address}`,
    react: FamilyInvite(props),
    text: familyInviteText(props),
  });

  revalidatePath('/portal/family');
  return { ok: true, message: `Invitation sent to ${parsed.data.email}.` };
}

export async function revokeFamilyLink(formData: FormData): Promise<void> {
  const profile = await requireProfile();
  if (isFamily(profile)) return;

  const linkId = z.string().uuid().safeParse(formData.get('linkId'));
  if (!linkId.success) return;

  const supabase = await createClient();
  await supabase.from('family_links').update({ status: 'revoked' }).eq('id', linkId.data);

  revalidatePath('/portal/family');
}

/* ------------------------------------------------------------------------ */

async function notifyStaff(subject: string, body: string) {
  try {
    await sendEmail({
      to: STAFF_NOTIFY_EMAIL,
      subject,
      react: StaffNote({ heading: subject, body }),
      text: body,
    });
  } catch (err) {
    console.error('[portal] staff notification failed', err);
  }
}
