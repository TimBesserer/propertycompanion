import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';

export const metadata: Metadata = {
  title: 'That link didn’t work',
  robots: { index: false },
};

export default function AuthCodeErrorPage() {
  return (
    <div className="container-pc max-w-prose py-16">
      <h1 className="text-3xl">That sign-in link didn’t work</h1>
      <p className="mt-5 text-lg">
        Sign-in links last one hour and can only be used once. If you opened an older email, or tapped the link twice,
        you’ll land here. Nothing is wrong with your account.
      </p>
      <div className="mt-8">
        <ButtonLink href="/login" size="lg">
          Send me a fresh link
        </ButtonLink>
      </div>
      <div className="mt-10 rounded-card border border-line bg-amber-lt p-6">
        <h2 className="font-sans text-xl">Or skip the whole business</h2>
        <p className="mt-2">Call or text us and a person will help you.</p>
        <p className="mt-3 text-2xl">
          <PhoneLink showHours />
        </p>
      </div>
    </div>
  );
}
