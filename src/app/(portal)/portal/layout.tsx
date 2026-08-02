import Link from 'next/link';
import { BrandLockup } from '@/components/ui/BrandMark';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { BUSINESS } from '@/lib/constants';
import { requireProfile } from '@/lib/auth';

// Placeholder shell — prompt 05 replaces this with the real portal nav.
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  // Server-side gate. The middleware is convenience; this is the boundary.
  await requireProfile();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="container-pc flex items-center justify-between py-3">
          <Link href="/portal" aria-label="Property Companion — member home">
            <BrandLockup className="h-12 w-auto" />
          </Link>
        </div>
      </header>
      <main id="main" className="container-pc flex-1 py-10">
        {children}
      </main>
      <footer className="border-t border-line bg-white py-8">
        <div className="container-pc">
          <p>
            Rather talk? Call or text <PhoneLink />, {BUSINESS.hours}.
          </p>
        </div>
      </footer>
    </div>
  );
}
