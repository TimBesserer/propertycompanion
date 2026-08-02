import Link from 'next/link';
import { cn } from '@/lib/cn';

export type AdminNavItem = { href: string; label: string; badge?: number };

/**
 * Thumb-sized nav that wraps rather than collapsing — the GM uses this
 * one-handed in a truck, and a hidden hamburger costs a tap.
 */
export function AdminNav({ items }: { items: AdminNavItem[] }) {
  return (
    <nav aria-label="Staff" className="border-b border-white/20 bg-navy">
      <ul className="container-pc flex flex-wrap gap-2 pb-3">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={cn(
                'inline-flex min-h-[46px] items-center gap-2 rounded-card px-4',
                'font-sans text-[17px] font-bold text-white hover:bg-white/15',
              )}
            >
              {item.label}
              {item.badge ? (
                <span className="rounded-full bg-amber-deep px-2 py-0.5 font-sans text-[15px] font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
