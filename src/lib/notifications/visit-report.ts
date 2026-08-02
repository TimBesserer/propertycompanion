import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/email/send';
import { VisitReport, visitReportText } from '@/lib/email/templates/VisitReport';
import { formatVisitDate, formatVisitTime, visitLabel, visitSummary } from '@/lib/visit-labels';
import { sendSms, toE164 } from '@/lib/sms/send';
import { alreadySent, logNotification } from './log';
import { channelsFor, recipientsForProperty, skipReason } from './recipients';
import { visitReportSms } from './messages';

export type VisitReportOutcome = { sent: number; skipped: number; failed: number };

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

/**
 * THE entry point for "a visit is done, tell everyone".
 *
 * Prompt 09 adds SMS by extending `channelsFor` and adding a branch in the
 * delivery loop — callers (the admin truck flow, the dispatch screen) never
 * change. Called from the status-change server action, not a DB trigger, so a
 * failure is visible to the person who pressed the button.
 */
export async function sendVisitReport(visitId: string): Promise<VisitReportOutcome> {
  const outcome: VisitReportOutcome = { sent: 0, skipped: 0, failed: 0 };
  const db = createAdminClient();

  const { data: visit } = await db.from('visits').select('*').eq('id', visitId).maybeSingle();
  if (!visit) return outcome;

  // A report without a photo isn't a report. Skipped visits send nothing at
  // all — that's a phone call from staff, not an automated message.
  if (visit.status !== 'done') return outcome;

  const { count: photoCount } = await db
    .from('visit_photos')
    .select('id', { count: 'exact', head: true })
    .eq('visit_id', visitId);

  if (!photoCount) return outcome;

  const { data: property } = await db
    .from('properties')
    .select('id, address, owner_id')
    .eq('id', visit.property_id)
    .maybeSingle();
  if (!property) return outcome;

  const recipients = await recipientsForProperty(property.id);
  const owner = recipients.find((r) => r.relation === 'client');
  const clientFirstName = owner?.profile.full_name?.trim().split(/\s+/)[0] ?? 'their';

  const headline = visitLabel(visit.visit_type);
  const note = visit.client_visible_note?.trim() || visitSummary(visit.visit_type);
  const whenLabel = visit.completed_at
    ? `${formatVisitDate(visit.completed_at)} at ${formatVisitTime(visit.completed_at)}`
    : formatVisitDate(visit.scheduled_for);
  const visitUrl = `${siteUrl()}/portal/visits/${visit.id}`;

  for (const recipient of recipients) {
    const channels = channelsFor(recipient.profile);

    if (channels.length === 0) {
      outcome.skipped += 1;
      await logNotification({
        visit_id: visit.id,
        property_id: property.id,
        profile_id: recipient.profile.id,
        kind: 'visit_report',
        channel: 'email',
        status: 'skipped',
        error: skipReason(recipient.profile),
        dedupe_key: `visit_report:${visit.id}:${recipient.profile.id}:email`,
        payload: { headline, address: property.address },
      });
      continue;
    }

    for (const channel of channels) {
      const dedupeKey = `visit_report:${visit.id}:${recipient.profile.id}:${channel}`;
      if (await alreadySent(dedupeKey)) continue;

      if (channel === 'email') {
        const props = {
          audience: recipient.relation,
          clientFirstName,
          headline,
          address: property.address,
          whenLabel,
          note,
          photoCount: photoCount ?? 0,
          visitUrl,
        } as const;

        const result = await sendEmail({
          to: recipient.profile.email!,
          subject: `${headline} at ${property.address}`,
          react: VisitReport(props),
          text: visitReportText(props),
        });

        if (result.error) outcome.failed += 1;
        else outcome.sent += 1;

        await logNotification({
          visit_id: visit.id,
          property_id: property.id,
          profile_id: recipient.profile.id,
          kind: 'visit_report',
          channel: 'email',
          status: result.error ? 'failed' : result.dryRun ? 'dry_run' : 'sent',
          recipient: recipient.profile.email,
          provider_id: result.id,
          error: result.error ?? null,
          sent_at: result.error ? null : new Date().toISOString(),
          dedupe_key: dedupeKey,
          payload: { headline, address: property.address, photoCount },
        });
      }

      if (channel === 'sms') {
        const to = toE164(recipient.profile.phone);
        if (!to) continue;

        const body = visitReportSms(property.address, note, visitUrl);
        const result = await sendSms({ to, body });

        if (result.error) outcome.failed += 1;
        else outcome.sent += 1;

        await logNotification({
          visit_id: visit.id,
          property_id: property.id,
          profile_id: recipient.profile.id,
          kind: 'visit_report',
          channel: 'sms',
          status: result.error ? 'failed' : result.dryRun ? 'dry_run' : 'sent',
          recipient: to,
          provider_id: result.id,
          error: result.error ?? null,
          sent_at: result.error ? null : new Date().toISOString(),
          dedupe_key: dedupeKey,
          payload: { body },
        });
      }
    }
  }

  return outcome;
}
