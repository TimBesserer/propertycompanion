import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { safeNextPath } from '@/lib/safe-redirect';
import { homeForRole } from '@/lib/auth';
import { promoteVerifiedStaff } from '@/lib/staff';

/**
 * Magic-link landing. Exchanges the code for a session, then routes by role:
 * staff → /admin, client/family → /portal (or the `next` path they asked for).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let destination = safeNextPath(next, '/portal');

  if (user) {
    // Getting here means an emailed link was just used, which proves the
    // address. If it is on the staff list, this is where the role is granted.
    await promoteVerifiedStaff(user);

    const { data: profile } = await supabase.from('profiles').select('role').eq('user_id', user.id).maybeSingle();
    // Any active family invites for this email are activated in prompt 05's
    // portal bootstrap, which runs on the first /portal render.
    if (!next) destination = homeForRole(profile?.role ?? 'client');
    if (next === '/portal' && profile?.role === 'staff') destination = '/admin';
  }

  return NextResponse.redirect(`${origin}${destination}`);
}
