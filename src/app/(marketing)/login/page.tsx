import type { Metadata } from 'next';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label, FieldError } from '@/components/ui/Label';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { BUSINESS } from '@/lib/constants';
import { safeNextPath } from '@/lib/safe-redirect';
import { sendMagicLink } from './actions';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your Property Companion member portal. No password to remember.',
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; sent?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next, '/portal');

  if (params.sent) {
    return (
      <div className="container-pc max-w-prose py-16">
        <h1 className="text-3xl">Check your email</h1>
        <p className="mt-5 text-lg">
          We’ve sent a sign-in link to <strong>{params.sent}</strong>. Open the email and tap the big button — that’s
          all there is to it. The link works for one hour.
        </p>
        <p className="mt-5">
          Nothing arriving? Look in your junk folder, or just call us and we’ll read you what you need over the phone.
        </p>
        <p className="mt-6 text-xl">
          <PhoneLink showHours />
        </p>
      </div>
    );
  }

  return (
    <div className="container-pc max-w-prose py-16">
      <h1 className="text-3xl">Sign in</h1>
      <p className="mt-5 text-lg">
        We’ll email you a sign-in link. <strong>No password to remember.</strong>
      </p>

      <form action={sendMagicLink} className="mt-8 space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <Label htmlFor="email">Your email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            className="mt-2"
            placeholder="you@example.com"
          />
          <FieldError>{params.error}</FieldError>
        </div>
        <Button type="submit" size="lg" fullWidth>
          Email me a sign-in link
        </Button>
      </form>

      <div className="mt-10 rounded-card border border-line bg-amber-lt p-6">
        <h2 className="font-sans text-xl">Rather not bother with email?</h2>
        <p className="mt-2">
          Call or text us and we’ll tell you anything the portal would — when we came, what we did, what you owe.
        </p>
        <p className="mt-3 text-xl">
          <PhoneLink />
        </p>
        <p className="text-slate">{BUSINESS.hours}</p>
      </div>
    </div>
  );
}
