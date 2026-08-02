import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendSms, toE164 } from '@/lib/sms/send';
import { sendEmail } from '@/lib/email/send';
import { StaffNote } from '@/lib/email/templates/StaffNote';
import { getSetting } from '@/lib/settings';
import { alreadySent, logNotification } from './log';
import { channelsFor, skipReason } from './recipients';
import { CAMPAIGNS, conversionAskSms, referralAskSms, reviewAskSms, type CampaignId } from './messages';
import type { Profile } from '@/types/domain';

export type CampaignCandidate = {
  profile: Profile;
  propertyId: string;
  address: string;
  completedVisits: number;
  eligible: boolean;
  alreadySent: boolean;
  reason?: string;
};

/**
 * Who could receive a campaign, and who already has.
 *
 * Eligibility is enforced here **and** again at send time, so a stale page or a
 * hand-crafted form post can't text somebody who hasn't earned the ask yet.
 */
export async function getCampaignCandidates(campaignId: CampaignId): Promise<CampaignCandidate[]> {
  const campaign = CAMPAIGNS[campaignId];
  const db = createAdminClient();

  const { data: memberships } = await db.from('memberships').select('property_id, status').eq('status', 'active');
  const propertyIds = (memberships ?? []).map((m) => m.property_id);
  if (propertyIds.length === 0) return [];

  const [{ data: properties }, { data: visits }, { data: sent }] = await Promise.all([
    db.from('properties').select('id, address, owner_id').in('id', propertyIds),
    db.from('visits').select('property_id, status').in('property_id', propertyIds).eq('status', 'done'),
    db.from('notifications').select('profile_id').eq('kind', `campaign:${campaignId}`),
  ]);

  const visitCount = new Map<string, number>();
  for (const visit of visits ?? []) {
    visitCount.set(visit.property_id, (visitCount.get(visit.property_id) ?? 0) + 1);
  }

  const sentProfiles = new Set((sent ?? []).map((n) => n.profile_id).filter(Boolean) as string[]);
  const ownerIds = [...new Set((properties ?? []).map((p) => p.owner_id))];
  const { data: owners } = ownerIds.length
    ? await db.from('profiles').select('*').in('id', ownerIds)
    : { data: [] as Profile[] };
  const ownerById = new Map((owners ?? []).map((o) => [o.id, o]));

  const out: CampaignCandidate[] = [];
  for (const property of properties ?? []) {
    const profile = ownerById.get(property.owner_id);
    if (!profile) continue;

    const completed = visitCount.get(property.id) ?? 0;
    const hasChannel = channelsFor(profile).length > 0;
    const eligible = completed >= campaign.minVisits && hasChannel;

    out.push({
      profile,
      propertyId: property.id,
      address: property.address,
      completedVisits: completed,
      eligible,
      alreadySent: sentProfiles.has(profile.id),
      reason: !hasChannel
        ? skipReason(profile)
        : completed < campaign.minVisits
          ? `Only ${completed} completed visit${completed === 1 ? '' : 's'} — needs ${campaign.minVisits}.`
          : undefined,
    });
  }

  return out.sort((a, b) => a.address.localeCompare(b.address));
}

function bodyFor(campaignId: CampaignId, address: string, reviewUrl: string): string {
  if (campaignId === 'review') return reviewAskSms(address, reviewUrl);
  if (campaignId === 'referral') return referralAskSms();
  return conversionAskSms();
}

export type CampaignOutcome = { sent: number; skipped: number; failed: number; notes: string[] };

/** Sends to the chosen members only, once each, ever. */
export async function sendCampaign(campaignId: CampaignId, profileIds: string[]): Promise<CampaignOutcome> {
  const outcome: CampaignOutcome = { sent: 0, skipped: 0, failed: 0, notes: [] };
  const campaign = CAMPAIGNS[campaignId];
  const reviewUrl = (await getSetting<string>('google_review_url')) || '';

  if (campaign.needsReviewUrl && !reviewUrl) {
    outcome.notes.push('No Google review link is set — add it in settings before sending this one.');
    return outcome;
  }

  const candidates = await getCampaignCandidates(campaignId);
  const chosen = candidates.filter((c) => profileIds.includes(c.profile.id));

  for (const candidate of chosen) {
    if (!candidate.eligible) {
      outcome.skipped += 1;
      outcome.notes.push(`${candidate.address}: ${candidate.reason ?? 'not eligible'}`);
      continue;
    }

    const channels = channelsFor(candidate.profile);
    const channel = channels[0];
    const dedupeKey = `campaign:${campaignId}:${candidate.profile.id}`;

    if (await alreadySent(dedupeKey)) {
      outcome.skipped += 1;
      outcome.notes.push(`${candidate.address}: already had this one.`);
      continue;
    }

    const body = bodyFor(campaignId, candidate.address, reviewUrl);

    if (channel === 'sms') {
      const to = toE164(candidate.profile.phone);
      if (!to) {
        outcome.skipped += 1;
        continue;
      }
      const result = await sendSms({ to, body });
      if (result.error) outcome.failed += 1;
      else outcome.sent += 1;

      await logNotification({
        property_id: candidate.propertyId,
        profile_id: candidate.profile.id,
        kind: `campaign:${campaignId}`,
        channel: 'sms',
        status: result.error ? 'failed' : result.dryRun ? 'dry_run' : 'sent',
        recipient: to,
        provider_id: result.id,
        error: result.error ?? null,
        sent_at: result.error ? null : new Date().toISOString(),
        dedupe_key: dedupeKey,
        payload: { body },
      });
      continue;
    }

    if (channel === 'email' && candidate.profile.email) {
      const result = await sendEmail({
        to: candidate.profile.email,
        subject: campaign.name,
        react: StaffNote({ heading: campaign.name, body }),
        text: body,
      });
      if (result.error) outcome.failed += 1;
      else outcome.sent += 1;

      await logNotification({
        property_id: candidate.propertyId,
        profile_id: candidate.profile.id,
        kind: `campaign:${campaignId}`,
        channel: 'email',
        status: result.error ? 'failed' : result.dryRun ? 'dry_run' : 'sent',
        recipient: candidate.profile.email,
        provider_id: result.id,
        error: result.error ?? null,
        sent_at: result.error ? null : new Date().toISOString(),
        dedupe_key: dedupeKey,
        payload: { body },
      });
    }
  }

  return outcome;
}
