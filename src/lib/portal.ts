import 'server-only';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Profile, Property } from '@/types/domain';

/**
 * Everything the portal reads goes through the **user-scoped** client, so RLS
 * decides what comes back. A plain `select('*')` on properties returns the
 * viewer's own properties for a client, and only actively-linked ones for a
 * family member. The admin client is used in exactly one place here: turning
 * an emailed invite into a live link on first sign-in.
 */

export async function getVisibleProperties(): Promise<Property[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('properties').select('*').order('created_at', { ascending: true });
  return data ?? [];
}

export function pickProperty(properties: Property[], requestedId?: string): Property | null {
  if (properties.length === 0) return null;
  if (requestedId) {
    const match = properties.find((p) => p.id === requestedId);
    if (match) return match;
  }
  return properties[0];
}

/**
 * First sign-in for an invited family member: match their email to any
 * `invited` family_links, activate them, and flip their role to 'family' if
 * they aren't a client in their own right. Runs once per portal render and is
 * a no-op after the first.
 */
export async function activateFamilyInvites(profile: Profile): Promise<boolean> {
  if (!profile.email || profile.role === 'staff') return false;

  try {
    const db = createAdminClient();

    // Exact match on the lower-cased address, never ILIKE: `_` and `%` are
    // legal in an email local part and would turn this lookup into a pattern
    // match against other people's invites.
    const { data: pending } = await db
      .from('family_links')
      .select('id, property_id')
      .eq('invite_email', profile.email.trim().toLowerCase())
      .eq('status', 'invited');

    if (!pending || pending.length === 0) return false;

    await db
      .from('family_links')
      .update({ family_id: profile.id, status: 'active' })
      .in(
        'id',
        pending.map((row) => row.id),
      );

    // Only promote to 'family' if they don't own property themselves — a
    // client whose sibling invited them stays a client.
    if (profile.role === 'client') {
      const { count } = await db
        .from('properties')
        .select('id', { count: 'exact', head: true })
        .eq('owner_id', profile.id);
      if (!count) {
        await db.from('profiles').update({ role: 'family' }).eq('id', profile.id);
      }
    }

    return true;
  } catch (err) {
    console.error('[portal] family invite activation failed', err);
    return false;
  }
}

export function firstName(profile: Profile): string {
  return profile.full_name?.trim().split(/\s+/)[0] ?? 'there';
}

/** Family members see visits and photos. They never see billing or sharing. */
export function isFamily(profile: Profile): boolean {
  return profile.role === 'family';
}
