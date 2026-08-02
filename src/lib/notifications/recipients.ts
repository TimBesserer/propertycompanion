import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { Profile } from '@/types/domain';
import { toE164 } from '@/lib/sms/send';
import type { NotificationChannel } from './log';

export type Recipient = {
  profile: Profile;
  relation: 'client' | 'family';
};

/**
 * Who hears about a visit: the property owner, plus every **active** family
 * link. An invited-but-not-yet-signed-in family member gets nothing — the link
 * isn't live until they accept, which is the whole point of the opt-in.
 */
export async function recipientsForProperty(propertyId: string): Promise<Recipient[]> {
  const db = createAdminClient();

  const { data: property } = await db.from('properties').select('owner_id').eq('id', propertyId).maybeSingle();
  if (!property) return [];

  const { data: owner } = await db.from('profiles').select('*').eq('id', property.owner_id).maybeSingle();

  const { data: links } = await db
    .from('family_links')
    .select('family_id')
    .eq('property_id', propertyId)
    .eq('status', 'active')
    .not('family_id', 'is', null);

  const familyIds = (links ?? []).map((l) => l.family_id).filter((id): id is string => Boolean(id));

  const { data: familyProfiles } = familyIds.length
    ? await db.from('profiles').select('*').in('id', familyIds)
    : { data: [] as Profile[] };

  const out: Recipient[] = [];
  if (owner) out.push({ profile: owner, relation: 'client' });
  for (const profile of familyProfiles ?? []) out.push({ profile, relation: 'family' });
  return out;
}

/**
 * Which channels a given person should be reached on. Every caller asks this
 * and nothing else decides — which is why the opt-out check lives here and not
 * at each send site.
 *
 * Preference first, then a hard fallback to whatever contact detail we
 * actually have: no email on file → SMS; no mobile → email. Somebody who
 * prefers texts but has no mobile still gets their report.
 *
 * `sms_opt_out` is absolute. A profile that replied STOP is never texted
 * again, whatever their preference says.
 */
export function channelsFor(profile: Profile): NotificationChannel[] {
  const email = Boolean(profile.email);
  const sms = Boolean(toE164(profile.phone)) && !profile.sms_opt_out;

  const preferred: NotificationChannel | null =
    profile.contact_pref === 'text' ? 'sms' : profile.contact_pref === 'email' ? 'email' : null;

  // 'phone' means they'd rather we rang them — we still send the record, just
  // without pretending a text is what they asked for.
  if (preferred === 'sms' && sms) return ['sms'];
  if (preferred === 'email' && email) return ['email'];

  if (email) return ['email'];
  if (sms) return ['sms'];
  return [];
}

/** Why we sent nothing, in words a human can read in the admin log. */
export function skipReason(profile: Profile): string {
  if (profile.sms_opt_out && !profile.email) return 'Texted STOP and has no email — ring them.';
  if (!profile.email && !toE164(profile.phone)) return 'No email and no mobile on file — ring them.';
  return 'No usable channel.';
}
