import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { Profile } from '@/types/domain';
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
 * Which channels a given person should be reached on.
 *
 * Prompt 06 ships email only. Prompt 09 adds SMS here and nowhere else — the
 * callers ask for "the channels for this person" and don't care what exists.
 *
 * The fallback rule is deliberate: preference first, then whatever contact
 * detail we actually have. Somebody who prefers texts but has no mobile still
 * gets the report.
 */
export function channelsFor(profile: Profile): NotificationChannel[] {
  const hasEmail = Boolean(profile.email);
  return hasEmail ? ['email'] : [];
}

/** Why we sent nothing, in words a human can read in the admin log. */
export function skipReason(profile: Profile): string {
  if (!profile.email) return 'No email on file — call or text them instead.';
  return 'No usable channel.';
}
