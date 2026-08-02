import 'server-only';

import twilio from 'twilio';

/**
 * One place SMS leaves the building.
 *
 * `SMS_DRY_RUN` defaults to **on** anywhere that isn't production, and to on
 * whenever the Twilio credentials are missing. A dry run logs the exact payload
 * and reports `dryRun: true` — it never silently pretends to have sent.
 *
 * Prerequisite before this can send for real: a Canadian 705 number, A2P 10DLC
 * / short-code registration completed with Twilio. See docs/runbook.md.
 */
export type SendSmsArgs = { to: string; body: string };
export type SendSmsResult = { id: string | null; dryRun: boolean; error?: string };

export function smsDryRun(): boolean {
  if (process.env.SMS_DRY_RUN === 'false') return false;
  if (process.env.SMS_DRY_RUN === 'true') return true;
  // No explicit setting: only production ever sends.
  return process.env.NODE_ENV !== 'production';
}

export function smsConfigured(): boolean {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER);
}

/** E.164 for Canada. "705-555-0142" → "+17055550142". */
export function toE164(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (raw.trim().startsWith('+')) return raw.trim();
  return null;
}

let client: ReturnType<typeof twilio> | null = null;

export async function sendSms(args: SendSmsArgs): Promise<SendSmsResult> {
  if (smsDryRun() || !smsConfigured()) {
    console.info('[sms:dry-run]', { to: args.to, body: args.body });
    return { id: null, dryRun: true };
  }

  try {
    if (!client) client = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!);
    const message = await client.messages.create({
      to: args.to,
      from: process.env.TWILIO_FROM_NUMBER!,
      body: args.body,
    });
    return { id: message.sid, dryRun: false };
  } catch (err) {
    return { id: null, dryRun: false, error: err instanceof Error ? err.message : 'Unknown SMS error' };
  }
}
