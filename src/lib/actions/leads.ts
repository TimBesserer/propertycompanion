'use server';

import { headers } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimit, sweepRateLimits } from '@/lib/rate-limit';
import { sendEmail, STAFF_NOTIFY_EMAIL } from '@/lib/email/send';
import { LeadNotification, leadNotificationText } from '@/lib/email/templates/LeadNotification';
import { contactSchema, reserveSchema } from '@/lib/schemas/lead';
import { serviceLabel } from '@/lib/schemas/lead-options';
import { isWaitlistMode } from '@/lib/settings';
import { AREA_LABELS } from '@/types/domain';
import { BUSINESS } from '@/lib/constants';

export type LeadFormState = {
  ok: boolean;
  fieldErrors?: Record<string, string>;
  formError?: string;
};

async function clientKey(): Promise<string> {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
}

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

function collectErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** The failure state seniors actually need: an apology and the phone number. */
const CANT_SAVE: LeadFormState = {
  ok: false,
  formError: `We’re sorry — that didn’t save. Please call or text us at ${BUSINESS.phone} and we’ll take your details down ourselves. It takes two minutes.`,
};

export async function submitReservation(_prev: LeadFormState | undefined, formData: FormData): Promise<LeadFormState> {
  // Honeypot: a filled "company" field is a bot. Pretend it worked.
  if (String(formData.get('company') ?? '') !== '') return { ok: true };

  const parsed = reserveSchema.safeParse({
    name: formData.get('name'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? undefined,
    address: formData.get('address'),
    area: formData.get('area'),
    service_interest: formData.get('service_interest'),
    heard_from: formData.get('heard_from') ?? undefined,
    notes: formData.get('notes') ?? undefined,
    parents_address: formData.get('parents_address') ?? undefined,
    parents_contact: formData.get('parents_contact') ?? undefined,
    company: formData.get('company') ?? undefined,
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: collectErrors(parsed.error.issues) };
  }

  sweepRateLimits();
  const limit = rateLimit(`reserve:${await clientKey()}`, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return {
      ok: false,
      formError: `That’s a few requests in a row — we’ve got you. If something went wrong, call us at ${BUSINESS.phone}.`,
    };
  }

  const input = parsed.data;
  const waitlist = await isWaitlistMode();
  const service = waitlist ? `waitlist:${input.service_interest}` : input.service_interest;

  // The "for my parents" block, if they filled it in, rides along in the notes
  // rather than in its own column — quoting is human anyway.
  const extraNotes = [
    input.notes?.trim() || null,
    input.parents_address ? `Parents’ address: ${input.parents_address}` : null,
    input.parents_contact ? `Best way to reach them: ${input.parents_contact}` : null,
  ].filter(Boolean);

  try {
    const db = createAdminClient();
    const { data, error } = await db
      .from('leads')
      .insert({
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        address: input.address,
        area: input.area,
        service_interest: service,
        heard_from: input.heard_from ?? null,
        notes: extraNotes.length ? extraNotes.join('\n') : null,
        status: 'new',
      })
      .select('id')
      .single();

    if (error || !data) return CANT_SAVE;

    await notifyStaffOfLead({
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      address: input.address,
      area: AREA_LABELS[input.area],
      serviceLabel: serviceLabel(service),
      heardFrom: input.heard_from ?? null,
      notes: extraNotes.join('\n') || null,
      leadId: data.id,
    });

    return { ok: true };
  } catch {
    return CANT_SAVE;
  }
}

export async function submitContactMessage(
  _prev: LeadFormState | undefined,
  formData: FormData,
): Promise<LeadFormState> {
  if (String(formData.get('company') ?? '') !== '') return { ok: true };

  const parsed = contactSchema.safeParse({
    name: formData.get('name'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? undefined,
    message: formData.get('message'),
    company: formData.get('company') ?? undefined,
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: collectErrors(parsed.error.issues) };
  }

  sweepRateLimits();
  const limit = rateLimit(`contact:${await clientKey()}`, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return {
      ok: false,
      formError: `That’s a few messages in a row — we’ve got you. If something went wrong, call us at ${BUSINESS.phone}.`,
    };
  }

  const input = parsed.data;

  try {
    const db = createAdminClient();
    const { data, error } = await db
      .from('leads')
      .insert({
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        address: null,
        service_interest: 'contact',
        notes: input.message,
        status: 'new',
      })
      .select('id')
      .single();

    if (error || !data) return CANT_SAVE;

    await notifyStaffOfLead({
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      address: 'Not given (contact page message)',
      area: null,
      serviceLabel: serviceLabel('contact'),
      heardFrom: null,
      notes: input.message,
      leadId: data.id,
    });

    return { ok: true };
  } catch {
    return CANT_SAVE;
  }
}

async function notifyStaffOfLead(args: {
  name: string;
  phone: string;
  email: string | null;
  address: string;
  area: string | null;
  serviceLabel: string;
  heardFrom: string | null;
  notes: string | null;
  leadId: string;
}) {
  const props = {
    name: args.name,
    phone: args.phone,
    email: args.email,
    address: args.address,
    area: args.area,
    serviceLabel: args.serviceLabel,
    heardFrom: args.heardFrom,
    notes: args.notes,
    adminUrl: `${siteUrl()}/admin/leads#lead-${args.leadId}`,
  };

  // A failed notification must never lose the lead — it's already in the DB.
  try {
    await sendEmail({
      to: STAFF_NOTIFY_EMAIL,
      subject: `New founding-spot request — ${args.name} (${args.serviceLabel})`,
      react: LeadNotification(props),
      text: leadNotificationText(props),
      replyTo: args.email ?? undefined,
    });
  } catch (err) {
    console.error('[leads] staff notification failed', err);
  }
}
