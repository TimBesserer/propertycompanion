'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getProfile } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { findStaffListing, normaliseEmail, prepareStaffAccount, promoteVerifiedStaff } from '@/lib/staff';

const MIN_PASSWORD = 10;

const emailField = z
  .string()
  .trim()
  .min(1, 'Please enter your email address.')
  .email('That doesn’t look like an email address.');

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params).toString()}`);
}

/** Everyday staff sign-in: email and password. */
export async function signInStaff(formData: FormData) {
  const parsed = z
    .object({ email: emailField, password: z.string().min(1, 'Please enter your password.') })
    .safeParse({ email: formData.get('email'), password: formData.get('password') });

  if (!parsed.success) {
    back('/staff', { error: parsed.error.issues[0]?.message ?? 'Please check your details.' });
  }

  const email = normaliseEmail(parsed.data.email);

  if (!rateLimit(`staff-password:${email}`, 8).ok) {
    back('/staff', { error: 'Too many tries. Wait ten minutes, or get a fresh code below.', email });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: parsed.data.password });

  if (error) {
    back('/staff', { error: 'That email and password don’t match.', email });
  }

  const profile = await getProfile();
  if (profile?.role !== 'staff') {
    await supabase.auth.signOut();
    back('/staff', { error: 'That email and password don’t match.', email });
  }

  redirect('/admin');
}

/**
 * First time, or forgotten password: email a one-time code, but only to an
 * address on the staff list. The answer on screen is the same either way.
 */
export async function sendStaffCode(formData: FormData) {
  const parsed = emailField.safeParse(formData.get('email'));
  if (!parsed.success) {
    back('/staff/code', { error: parsed.error.issues[0]?.message ?? 'Please check your email address.' });
  }

  const email = normaliseEmail(parsed.data);

  if (!rateLimit(`staff-code:${email}`, 4).ok) {
    back('/staff/code', { error: 'We’ve sent a few already. Check your inbox, or try again in ten minutes.' });
  }

  const listing = await findStaffListing(email);
  if (listing) {
    await prepareStaffAccount(listing);
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent('/staff/password')}`,
      },
    });
    if (error) console.error('[staff] code email failed', error.message);
  }

  back('/staff/code', { sent: email });
}

/** Check the emailed code. A good code proves the address, so promote here. */
export async function verifyStaffCode(formData: FormData) {
  const parsed = z
    .object({
      email: emailField,
      code: z
        .string()
        .transform((value) => value.replace(/\s+/g, ''))
        .pipe(z.string().regex(/^\d{6,10}$/, 'Enter the code from the email, numbers only.')),
    })
    .safeParse({ email: formData.get('email'), code: formData.get('code') });

  const emailForRetry = normaliseEmail(String(formData.get('email') ?? ''));

  if (!parsed.success) {
    back('/staff/code', { sent: emailForRetry, error: parsed.error.issues[0]?.message ?? 'Please check the code.' });
  }

  const email = normaliseEmail(parsed.data.email);

  if (!rateLimit(`staff-verify:${email}`, 8).ok) {
    back('/staff/code', { error: 'Too many tries. Wait ten minutes, then ask for a fresh code.' });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: parsed.data.code, type: 'email' });

  if (error || !data.user) {
    back('/staff/code', { sent: email, error: 'That code didn’t work. Codes last one hour and work once.' });
  }

  const isStaff = await promoteVerifiedStaff(data.user);
  if (!isStaff) {
    await supabase.auth.signOut();
    back('/staff/code', { sent: email, error: 'That code didn’t work. Codes last one hour and work once.' });
  }

  redirect('/staff/password');
}

/** Set (or reset) the password. Only reachable once signed in as staff. */
export async function setStaffPassword(formData: FormData) {
  const profile = await getProfile();
  if (!profile || profile.role !== 'staff') redirect('/staff');

  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm') ?? '');

  if (password.length < MIN_PASSWORD) {
    back('/staff/password', { error: `Use at least ${MIN_PASSWORD} characters.` });
  }
  if (password !== confirm) {
    back('/staff/password', { error: 'Those two don’t match. Try again.' });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    const weak = error.code === 'weak_password';
    back('/staff/password', {
      error: weak ? 'That password is too easy to guess. Try a longer one.' : 'We couldn’t save that just now. Try again.',
    });
  }

  // Any other device signed in to this account has to sign in again.
  await supabase.auth.signOut({ scope: 'others' });

  redirect('/admin');
}
