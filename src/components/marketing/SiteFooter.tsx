import Link from 'next/link';
import { BrandIcon } from '@/components/ui/BrandMark';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { BUSINESS, COPY } from '@/lib/constants';

/** Footer carries the NAP (name/area/phone), the trust line and the referral line. */
export function SiteFooter() {
  return (
    <footer className="mt-16 bg-navy text-white">
      <div className="container-pc grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <BrandIcon className="h-12 w-12 text-white" />
            <div>
              <p className="font-sans text-[20px] font-bold leading-tight">{BUSINESS.name}</p>
              <p className="font-sans text-[16px] text-white/80">{BUSINESS.tagline}</p>
            </div>
          </div>
          <p className="mt-4 text-white/90">{BUSINESS.legalArea}</p>
        </div>

        <div>
          <h2 className="font-sans text-[18px] font-bold text-white">Rather talk to a person?</h2>
          <p className="mt-2 text-[24px] font-bold">
            <PhoneLink className="text-white" />
          </p>
          <p className="text-white/90">{BUSINESS.hours}</p>
          <p className="mt-3 text-white/90">
            <a href={`mailto:${BUSINESS.email}`} className="text-white underline underline-offset-4">
              {BUSINESS.email}
            </a>
          </p>
        </div>

        <nav aria-label="Footer">
          <h2 className="font-sans text-[18px] font-bold text-white">Pages</h2>
          <ul className="mt-2 space-y-2 font-sans text-[17px]">
            {[
              { href: '/property-watch', label: 'Property Watch' },
              { href: '/lawn-care', label: 'Lawn Care' },
              { href: '/families', label: 'For families' },
              { href: '/faq', label: 'Questions' },
              { href: '/reserve', label: 'Reserve your spot' },
              { href: '/privacy', label: 'Privacy' },
              { href: '/portal', label: 'Staff sign in' },
            ].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-white underline-offset-4 hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/20">
        <div className="container-pc flex flex-col gap-2 py-6 font-sans text-[16px] text-white/90 sm:flex-row sm:items-center sm:justify-between">
          <p>{COPY.trustStrip}</p>
          <p>{COPY.referralLine}</p>
        </div>
      </div>
    </footer>
  );
}
