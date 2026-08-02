import 'server-only';

import { Resend } from 'resend';
import type { ReactElement } from 'react';

/**
 * One place email leaves the building. Everything else (lead alerts, visit
 * reports, receipts, invites) calls `sendEmail`.
 *
 * With no RESEND_API_KEY the call becomes a dry run: it logs the payload and
 * returns `{ dryRun: true }` instead of throwing, so local development and the
 * offline build never depend on a live provider.
 */
export type SendEmailArgs = {
  to: string | string[];
  subject: string;
  react: ReactElement;
  /** Plain-text fallback. Always provide one — some seniors' clients prefer it. */
  text: string;
  replyTo?: string;
};

export type SendEmailResult = { id: string | null; dryRun: boolean; error?: string };

export const EMAIL_FROM = process.env.EMAIL_FROM ?? 'Property Companion <hello@propertycompanion.ca>';
export const STAFF_NOTIFY_EMAIL = process.env.STAFF_NOTIFY_EMAIL ?? 'staff@propertycompanion.ca';

let resend: Resend | null = null;

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!resend) resend = new Resend(key);
  return resend;
}

export async function sendEmail(args: SendEmailArgs): Promise<SendEmailResult> {
  const client = getResend();

  if (!client) {
    console.info('[email:dry-run]', {
      to: args.to,
      subject: args.subject,
      preview: args.text.slice(0, 200),
    });
    return { id: null, dryRun: true };
  }

  try {
    const { data, error } = await client.emails.send({
      from: EMAIL_FROM,
      to: Array.isArray(args.to) ? args.to : [args.to],
      subject: args.subject,
      react: args.react,
      text: args.text,
      replyTo: args.replyTo,
    });

    if (error) return { id: null, dryRun: false, error: error.message };
    return { id: data?.id ?? null, dryRun: false };
  } catch (err) {
    return { id: null, dryRun: false, error: err instanceof Error ? err.message : 'Unknown email error' };
  }
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}
