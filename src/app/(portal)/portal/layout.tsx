import Link from 'next/link';
import { BrandLockup } from '@/components/ui/BrandMark';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { PortalNav } from '@/components/portal/PortalNav';
import { BUSINESS } from '@/lib/constants';
import { requireProfile } from '@/lib/auth';
import { activateFamilyInvites, isFamily } from '@/lib/portal';
import { signOut } from '@/app/(marketing)/login/actions';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  // Server-side gate. The middleware is convenience; this is the boundary.
  const profile = await requireProfile();

  // First sign-in after a family invite turns the invite into a live link.
  await activateFamilyInvites(profile);

  const family = isFamily(profile);
  const items = family
    ? [
        { href: '/portal', label: 'Home' },
        { href: '/portal/visits', label: 'Visits' },
        { href: '/portal/help', label: 'Help' },
      ]
    : [
        { href: '/portal', label: 'Home' },
        { href: '/portal/visits', label: 'Visits' },
        { href: '/portal/billing', label: 'Billing' },
        { href: '/portal/family', label: 'Family' },
        { href: '/portal/help', label: 'Help' },
      ];

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header className="border-b border-line bg-white">
        <div className="container-pc flex items-center justify-between gap-4 py-3">
          <Link href="/portal" aria-label="Property Companion — member home">
            <BrandLockup className="h-12 w-auto sm:h-14" />
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-[52px] font-sans text-[17px] font-bold text-navy underline underline-offset-4"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <PortalNav items={items} />

      {/* pb leaves room for the fixed bottom bar on phones */}
      <main id="main" className="container-pc flex-1 py-8 pb-28 sm:pb-8">
        {children}
      </main>

      <footer className="border-t border-line bg-white py-8 pb-28 sm:pb-8">
        <div className="container-pc">
          <p className="text-lg">
            Rather talk? Call or text <PhoneLink />, {BUSINESS.hours}.
          </p>
        </div>
      </footer>
    </div>
  );
}
