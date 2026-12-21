import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label, FieldError } from '@/components/ui/Label';
import { getProfile } from '@/lib/auth';
import { setStaffPassword } from '../actions';

export const metadata: Metadata = {
  title: 'Choose a password',
  robots: { index: false },
};

export default async function StaffPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  // Only reachable signed in as staff, which means the emailed code or link
  // was just used. Everyone else starts at the sign-in page.
  const profile = await getProfile();
  if (!profile || profile.role !== 'staff') redirect('/staff');

  return (
    <div className="container-pc max-w-prose py-16">
      <h1 className="text-3xl">Choose a password</h1>
      <p className="mt-5 text-lg">
        You’re in. Pick a password so next time is quick. Let your phone save it when it offers.
      </p>

      <form action={setStaffPassword} className="mt-8 space-y-4">
        {/* Lets the phone's password manager file the password under the right address. */}
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            readOnly
            defaultValue={profile.email ?? ''}
            className="mt-2 bg-bg"
          />
        </div>
        <div>
          <Label htmlFor="password" hint="At least 10 characters.">
            New password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            className="mt-2"
          />
        </div>
        <div>
          <Label htmlFor="confirm">Same password again</Label>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            className="mt-2"
          />
          <FieldError>{params.error}</FieldError>
        </div>
        <Button type="submit" size="lg" fullWidth>
          Save and go to today’s visits
        </Button>
      </form>
    </div>
  );
}
