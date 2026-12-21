import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label, FieldError } from '@/components/ui/Label';
import { sendStaffCode, verifyStaffCode } from '../actions';

export const metadata: Metadata = {
  title: 'Staff sign-in code',
  robots: { index: false },
};

export default async function StaffCodePage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const params = await searchParams;

  if (params.sent) {
    return (
      <div className="container-pc max-w-prose py-16">
        <h1 className="text-3xl">Check your email</h1>
        <p className="mt-5 text-lg">
          If <strong>{params.sent}</strong> is on the staff list, a code is on its way. Type it in below, or tap the
          link in the same email. It works for one hour.
        </p>

        <form action={verifyStaffCode} className="mt-8 space-y-4">
          <input type="hidden" name="email" value={params.sent} />
          <div>
            <Label htmlFor="code">Code from the email</Label>
            <Input
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]*"
              required
              autoFocus
              className="mt-2 tracking-[0.3em]"
            />
            <FieldError>{params.error}</FieldError>
          </div>
          <Button type="submit" size="lg" fullWidth>
            Continue
          </Button>
        </form>

        <p className="mt-8">
          Nothing arriving? Look in your junk folder, or{' '}
          <Link href="/staff/code" className="font-sans font-bold underline decoration-2 underline-offset-4">
            send another code
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="container-pc max-w-prose py-16">
      <h1 className="text-3xl">Get a sign-in code</h1>
      <p className="mt-5 text-lg">
        Enter the email address Tim has on the staff list. We’ll send a code, then you pick a password.
      </p>

      <form action={sendStaffCode} className="mt-8 space-y-4">
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            className="mt-2"
          />
          <FieldError>{params.error}</FieldError>
        </div>
        <Button type="submit" size="lg" fullWidth>
          Email me a code
        </Button>
      </form>

      <p className="mt-8">
        <Link href="/staff" className="font-sans font-bold underline decoration-2 underline-offset-4">
          Back to staff sign in
        </Link>
      </p>
    </div>
  );
}
