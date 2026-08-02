import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Uptime check target. Deliberately dependency-free: it answers "is the app
 * serving?", not "is Supabase up?" — a database blip should not make an uptime
 * monitor page somebody at 3am when the marketing site is still serving fine.
 *
 * It does report which integrations are configured, which is the fastest way to
 * catch a deploy that shipped without its environment.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      time: new Date().toISOString(),
      configured: {
        supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
        stripe: Boolean(process.env.STRIPE_SECRET_KEY),
        stripeWebhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        resend: Boolean(process.env.RESEND_API_KEY),
        twilio: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
        smsDryRun: process.env.SMS_DRY_RUN !== 'false',
        taxEnabled: process.env.TAX_ENABLED !== 'false',
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
