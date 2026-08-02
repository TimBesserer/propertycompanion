import Link from 'next/link';
import { PhoneLink } from '@/components/ui/PhoneLink';

export default function PortalNotFound() {
  return (
    <div className="rounded-card border border-line bg-white p-8">
      <h1 className="text-3xl">We can’t find that page</h1>
      <p className="mt-4 text-lg">
        It may have been a visit at a property you’re not signed up to see, or a link that’s gone stale. Nothing is
        wrong with your account.
      </p>
      <p className="mt-4 text-lg">
        <Link href="/portal" className="font-sans font-bold underline underline-offset-4">
          Back to your home care
        </Link>
      </p>
      <p className="mt-6 text-2xl">
        <PhoneLink showHours />
      </p>
    </div>
  );
}
