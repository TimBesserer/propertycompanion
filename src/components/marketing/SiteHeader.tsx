import Link from 'next/link';
import { BrandLockup } from '@/components/ui/BrandMark';
import { PhoneButton } from '@/components/ui/PhoneLink';

const NAV = [
  { href: '/memberships', label: 'Memberships' },
  { href: '/cottage-watch', label: 'Cottage Watch' },
  { href: '/families', label: 'For Families' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

/**
 * Header. The phone button is visible at every width — a senior should never
 * have to open a menu to find the number. Mobile nav is a native <details>,
 * so the marketing site ships zero client JS.
 */
export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="container-pc flex items-center justify-between gap-4 py-3">
        {/* The lockup gives way first at 320px (WCAG reflow) — the phone
            button and the menu must never be pushed off-screen. */}
        <Link href="/" className="min-w-0 shrink" aria-label="Property Companion — home">
          <BrandLockup className="h-10 w-auto max-w-[46vw] sm:h-12 sm:max-w-none lg:h-14" priority />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-6 font-sans text-[17px] font-bold">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-navy hover:text-amber hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <PhoneButton compact />
          <details className="relative lg:hidden">
            <summary
              className="flex min-h-[52px] min-w-[52px] cursor-pointer list-none items-center justify-center rounded-card border-2 border-navy px-3 font-sans font-bold text-navy"
              aria-label="Menu"
            >
              <span aria-hidden="true">☰</span>
            </summary>
            <ul className="absolute right-0 z-40 mt-2 w-64 rounded-card border border-line bg-white p-2 shadow-lg">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="block rounded-card px-4 py-3 font-sans text-[18px] font-bold text-navy hover:bg-amber-lt"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/reserve"
                  className="mt-1 block rounded-card bg-amber-deep px-4 py-3 text-center font-sans text-[18px] font-bold text-white"
                >
                  Reserve a spot
                </Link>
              </li>
            </ul>
          </details>
        </div>
      </div>
    </header>
  );
}
