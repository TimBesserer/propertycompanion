import { NextResponse, type NextRequest } from 'next/server';
import twilio from 'twilio';
import { createAdminClient } from '@/lib/supabase/admin';
import { toE164 } from '@/lib/sms/send';
import { notifyStaffPlain } from '@/lib/billing/receipts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Twilio's standard opt-out and opt-in keywords. */
const STOP_WORDS = ['stop', 'stopall', 'unsubscribe', 'cancel', 'end', 'quit'];
const START_WORDS = ['start', 'unstop', 'yes'];

/**
 * Inbound texts.
 *
 * Two jobs, both non-negotiable:
 *  1. **Compliance** — STOP marks the profile `sms_opt_out`, and `channelsFor()`
 *     then refuses to text them from anywhere in the app.
 *  2. **A human answers** — every other reply is logged and forwarded to staff.
 *     Seniors text back "thank you" and real questions; nothing here auto-replies.
 */
export async function POST(request: NextRequest) {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const raw = await request.text();
  const params = Object.fromEntries(new URLSearchParams(raw));

  // Signature check. Without a token configured we refuse rather than trust it.
  const signature = request.headers.get('x-twilio-signature');
  if (!authToken) {
    console.error('[twilio-webhook] TWILIO_AUTH_TOKEN not set');
    return NextResponse.json({ error: 'not configured' }, { status: 500 });
  }
  const url = process.env.NEXT_PUBLIC_SITE_URL
    ? `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/twilio`
    : request.url;

  if (!signature || !twilio.validateRequest(authToken, signature, url, params)) {
    return NextResponse.json({ error: 'invalid signature' }, { status: 403 });
  }

  const from = String(params.From ?? '');
  const body = String(params.Body ?? '').trim();
  const messageSid = String(params.MessageSid ?? '') || null;
  const normalised = toE164(from) ?? from;
  const keyword = body.toLowerCase().replace(/[^a-z]/g, '');

  const db = createAdminClient();

  // Match the sender to a profile by phone number, however they stored it.
  const { data: profiles } = await db.from('profiles').select('id, full_name, phone');
  const match = (profiles ?? []).find((p) => toE164(p.phone) === normalised);

  if (match && STOP_WORDS.includes(keyword)) {
    await db.from('profiles').update({ sms_opt_out: true }).eq('id', match.id);
  }
  if (match && START_WORDS.includes(keyword)) {
    await db.from('profiles').update({ sms_opt_out: false }).eq('id', match.id);
  }

  await db.from('inbound_messages').insert({
    from_number: normalised,
    body,
    profile_id: match?.id ?? null,
    provider_id: messageSid,
    forwarded_at: new Date().toISOString(),
  });

  await notifyStaffPlain(
    `Text from ${match?.full_name ?? normalised}`,
    [
      `${match?.full_name ?? 'Somebody'} (${normalised}) texted back:`,
      '',
      body || '(no text)',
      '',
      STOP_WORDS.includes(keyword)
        ? 'This was a STOP — they are now opted out of texts and will not be messaged again.'
        : 'Reply from your own phone. Nothing was sent back automatically.',
    ].join('\n'),
  );

  // Empty TwiML: acknowledged, no automatic reply.
  return new NextResponse('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
    status: 200,
    headers: { 'Content-Type': 'text/xml' },
  });
}
