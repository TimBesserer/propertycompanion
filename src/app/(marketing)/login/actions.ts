'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { safeNextPath } from '@/lib/safe-redirect';
import { findStaffListing, prepareStaffAccount } from '@/lib/staff';

const schema = z.object({
  email: z.string().trim().min(1, 'Please enter your email address.').email('That doesn’t look like an email address.'),
  next: z.string().optional(),
});

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

/**
 * Magic link only — no passwords to remember, ever. Errors come back on the
 * query string so the page stays a Server Component with zero client JS.
 */
export async function sendMagicLink(formData: FormData) {
  const parsed = schema.safeParse({
    email: formData.get('email'),
    next: formData.get('next'),
  });

  const next = safeNextPath(String(formData.get('next') ?? ''), '/portal');

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Please check your email address.';
    redirect(`/login?error=${encodeURIComponent(message)}&next=${encodeURIComponent(next)}`);
  }

  // A staff address can sign in from here too; the callback promotes it, so
  // the account gets the same preparation the staff page gives it.
  const staffListing = await findStaffListing(parsed.data.email);
  if (staffListing) await prepareStaffAccount(staffListing);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    redirect(
      `/login?error=${encodeURIComponent('We couldn’t send that link just now.')}&next=${encodeURIComponent(next)}`,
    );
  }

  redirect(`/login?sent=${encodeURIComponent(parsed.data.email)}`);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}
