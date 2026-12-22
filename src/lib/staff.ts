import 'server-only';

import { randomBytes } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Staff access is locked to the `staff_allowlist` table. Nobody becomes staff
 * by signing up: a profile is promoted only after its owner has proved they
 * hold an allowlisted address (emailed code or emailed link), and the database
 * refuses the role for anyone else.
 */
export type StaffListing = { email: string; full_name: string | null };

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** The allowlist row for this address, or null. */
export async function findStaffListing(email: string | null | undefined): Promise<StaffListing | null> {
  if (!email) return null;
  const db = createAdminClient();
  const { data, error } = await db
    .from('staff_allowlist')
    .select('email, full_name')
    .eq('email', normaliseEmail(email))
    .maybeSingle();
  // A failed lookup looks the same to the visitor as "not on the list", so it
  // has to be loud in the logs.
  if (error) console.error('[staff] allowlist lookup failed', error.message);
  return data ?? null;
}

/**
 * Run BEFORE emailing a code or link to an allowlisted address.
 *
 *  - No account yet: create it here, confirmed and passwordless, so nobody
 *    else can register the address first.
 *  - An account exists but is not staff yet: scrap whatever password it has.
 *    If a stranger registered the address before its owner did, their password
 *    dies here, before the owner is ever promoted.
 *
 * Established staff are left alone, so this cannot be used to lock anyone out.
 */
export async function prepareStaffAccount(listing: StaffListing): Promise<void> {
  const db = createAdminClient();

  const { error: createError } = await db.auth.admin.createUser({
    email: listing.email,
    email_confirm: true,
    user_metadata: listing.full_name ? { full_name: listing.full_name } : {},
  });
  if (!createError) return;

  // Already registered. Find the account by its sign-in email.
  const { data: list, error: listError } = await db.auth.admin.listUsers({ perPage: 1000 });
  const user = list?.users.find((u) => u.email?.toLowerCase() === listing.email);
  if (!user) {
    console.error('[staff] could not create or find the account', createError.message, listError?.message ?? '');
    return;
  }

  const { data: profile } = await db.from('profiles').select('role').eq('user_id', user.id).maybeSingle();
  if (profile?.role === 'staff') return;

  await db.auth.admin.updateUserById(user.id, {
    password: `${randomBytes(32).toString('base64url')}aA1!`,
  });
}

/**
 * Promote a user who has JUST proved they hold their email address. Call only
 * straight after a successful code verification or email-link exchange.
 * Returns true when the user is (now) staff.
 */
export async function promoteVerifiedStaff(user: { id: string; email?: string | null }): Promise<boolean> {
  const listing = await findStaffListing(user.email);
  if (!listing) return false;

  const db = createAdminClient();
  const { data: profile } = await db.from('profiles').select('id, role, full_name').eq('user_id', user.id).maybeSingle();
  if (!profile) return false;
  if (profile.role === 'staff') return true;

  const { error } = await db
    .from('profiles')
    .update({ role: 'staff', full_name: profile.full_name ?? listing.full_name })
    .eq('id', profile.id);

  if (error) {
    console.error('[staff] promotion failed', error.message);
    return false;
  }
  return true;
}
