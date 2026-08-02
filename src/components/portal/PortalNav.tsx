'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

export type PortalNavItem = { href: string; label: string };

/**
 * Bottom tab bar on a phone, top row on a desktop. Big targets, always
 * labelled — no icon-only navigation for this audience.
 */
export function PortalNav({ items }: { items: PortalNavItem[] }) {
  const pathname = usePathname();

  const isActive = (href: string) => (href === '/portal' ? pathname === '/portal' : pathname.startsWith(href));

  return (
    <nav
      aria-label="Member"
      className={cn(
        'border-line bg-white',
        // phone: pinned to the bottom, above the home indicator
        'fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)]',
        // desktop: back in the flow, under the header
        'sm:static sm:border-b sm:border-t-0 sm:pb-0',
      )}
    >
      <ul className="container-pc flex justify-between gap-1 sm:justify-start sm:gap-2">
        {items.map((item) => (
          <li key={item.href} className="flex-1 sm:flex-none">
            <Link
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={cn(
                'flex min-h-[60px] items-center justify-center rounded-card px-3 text-center',
                'font-sans text-[17px] font-bold sm:px-5',
                isActive(item.href) ? 'bg-navy text-white' : 'text-navy hover:bg-amber-lt',
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
