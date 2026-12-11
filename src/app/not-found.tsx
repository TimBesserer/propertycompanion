import Link from 'next/link';
import { BrandIcon } from '@/components/ui/BrandMark';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { ButtonLink } from '@/components/ui/Button';
import { BUSINESS } from '@/lib/constants';

export const metadata = { title: 'Page not found' };

/** On-brand 404 with the phone number — every error state has an escape hatch. */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="container-pc flex items-center gap-3 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="Property Companion — home">
            <BrandIcon className="h-10 w-10 text-navy" />
            <span className="font-sans text-[19px] font-bold text-navy">{BUSINESS.name}</span>
          </Link>
        </div>
      </header>

      <main className="container-pc max-w-prose flex-1 py-16">
        <h1 className="text-4xl">We can’t find that page</h1>
        <p className="mt-5 text-lg">
          The link may be old, or we may have moved something. Nothing is wrong at your end.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/" size="lg">
            Back to the start
          </ButtonLink>
          <ButtonLink href="/property-watch" size="lg" variant="ghost">
            See Property Watch
          </ButtonLink>
        </div>

        <div className="mt-10 rounded-card border-2 border-amber bg-amber-lt p-6">
          <h2 className="font-sans text-xl">Rather just talk to somebody?</h2>
          <p className="mt-2">A person answers, {BUSINESS.hours}.</p>
          <p className="mt-3 text-3xl font-bold text-navy">
            <PhoneLink />
          </p>
        </div>
      </main>
    </div>
  );
}
