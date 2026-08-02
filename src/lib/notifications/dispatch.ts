import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendSms, toE164 } from '@/lib/sms/send';
import { sendEmail } from '@/lib/email/send';
import { StaffNote } from '@/lib/email/templates/StaffNote';
import { alreadySent, logNotification } from './log';
import { channelsFor, recipientsForProperty, skipReason } from './recipients';
import { dispatchEmailBody, dispatchSms } from './messages';

export type DispatchNotifyOutcome = { sent: number; skipped: number; failed: number };

/**
 * "The snow's here — we're coming today."
 *
 * Sent once per person per storm: the dedupe key is
 * `dispatch_started:{eventId}:{profileId}:{channel}`, so pressing the storm
 * button twice, or a retry after a flaky signal, never double-texts anybody.
 *
 * Only the property **owner** is announced to — family members get the photo
 * afterwards, which is the thing they actually want; a "we're on our way" text
 * to a daughter in Toronto is noise.
 */
export async function notifyDispatchStarted(eventId: string): Promise<DispatchNotifyOutcome> {
  const outcome: DispatchNotifyOutcome = { sent: 0, skipped: 0, failed: 0 };
  const db = createAdminClient();

  const { data: event } = await db.from('dispatch_events').select('*').eq('id', eventId).maybeSingle();
  if (!event) return outcome;

  const { data: visits } = await db.from('visits').select('property_id').eq('dispatch_event_id', eventId);
  const propertyIds = [...new Set((visits ?? []).map((v) => v.property_id))];

  for (const propertyId of propertyIds) {
    const { data: property } = await db.from('properties').select('address').eq('id', propertyId).maybeSingle();
    const recipients = (await recipientsForProperty(propertyId)).filter((r) => r.relation === 'client');

    for (const recipient of recipients) {
      const channels = channelsFor(recipient.profile);

      if (channels.length === 0) {
        outcome.skipped += 1;
        await logNotification({
          dispatch_event_id: eventId,
          property_id: propertyId,
          profile_id: recipient.profile.id,
          kind: 'dispatch_started',
          channel: 'sms',
          status: 'skipped',
          error: skipReason(recipient.profile),
          dedupe_key: `dispatch_started:${eventId}:${recipient.profile.id}:none`,
          payload: { address: property?.address ?? null },
        });
        continue;
      }

      for (const channel of channels) {
        const dedupeKey = `dispatch_started:${eventId}:${recipient.profile.id}:${channel}`;
        if (await alreadySent(dedupeKey)) continue;

        if (channel === 'sms') {
          const to = toE164(recipient.profile.phone);
          if (!to) continue;

          const body = dispatchSms();
          const result = await sendSms({ to, body });
          if (result.error) outcome.failed += 1;
          else outcome.sent += 1;

          await logNotification({
            dispatch_event_id: eventId,
            property_id: propertyId,
            profile_id: recipient.profile.id,
            kind: 'dispatch_started',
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

        if (channel === 'email' && recipient.profile.email) {
          const body = dispatchEmailBody(event.trigger_note);
          const result = await sendEmail({
            to: recipient.profile.email,
            subject: 'We’re coming today',
            react: StaffNote({ heading: 'We’re coming today', body }),
            text: body,
          });

          if (result.error) outcome.failed += 1;
          else outcome.sent += 1;

          await logNotification({
            dispatch_event_id: eventId,
            property_id: propertyId,
            profile_id: recipient.profile.id,
            kind: 'dispatch_started',
            channel: 'email',
            status: result.error ? 'failed' : result.dryRun ? 'dry_run' : 'sent',
            recipient: recipient.profile.email,
            provider_id: result.id,
            error: result.error ?? null,
            sent_at: result.error ? null : new Date().toISOString(),
            dedupe_key: dedupeKey,
            payload: { body },
          });
        }
      }
    }
  }

  return outcome;
}
