import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label, FieldError } from '@/components/ui/Label';
import { getProfile } from '@/lib/auth';
import { signInStaff } from './actions';

export const metadata: Metadata = {
  title: 'Staff sign in',
  robots: { index: false },
};

export default async function StaffSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; email?: string }>;
}) {
  const params = await searchParams;

  const profile = await getProfile();
  if (profile?.role === 'staff') redirect('/admin');

  return (
    <div className="container-pc max-w-prose py-16">
      <h1 className="text-3xl">Staff sign in</h1>
      <p className="mt-5 text-lg">For the Property Companion crew. Clients don’t need to sign in.</p>

      <form action={signInStaff} className="mt-8 space-y-4">
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            defaultValue={params.email ?? ''}
            className="mt-2"
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-2"
          />
          <FieldError>{params.error}</FieldError>
        </div>
        <Button type="submit" size="lg" fullWidth>
          Sign in
        </Button>
      </form>

      <div className="mt-10 rounded-card border border-line bg-amber-lt p-6">
        <h2 className="font-sans text-xl">First time here, or forgot your password?</h2>
        <p className="mt-2">We’ll email you a code, then you pick a password.</p>
        <p className="mt-3 font-sans text-[19px] font-bold">
          <Link href="/staff/code" className="underline decoration-2 underline-offset-4">
            Email me a code
          </Link>
        </p>
      </div>
    </div>
  );
}
