import 'server-only';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile, Role } from '@/types/domain';

/** The signed-in user's profile, or null. Never throws for a signed-out visitor. */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
  return data ?? null;
}

/** Portal guard. Sends signed-out visitors to /login with a return path. */
export async function requireProfile(returnTo = '/portal'): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return profile;
}

/**
 * Admin guard. Staff sign in at /staff (email + password; see lib/staff.ts
 * for how the role is granted). Checked server-side on every admin page and action — the
 * middleware is a convenience, not the security boundary.
 */
export async function requireStaff(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect('/staff');
  if (profile.role !== 'staff') redirect('/portal');
  return profile;
}

/** Throwing variant for Server Actions, where redirect() would be wrong. */
export async function assertStaff(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile || profile.role !== 'staff') {
    throw new Error('Not authorised: staff only');
  }
  return profile;
}

/** Where a user lands after sign-in. */
export function homeForRole(role: Role | string): string {
  return role === 'staff' ? '/admin' : '/portal';
}
