import Image from 'next/image';

/** Horizontal lockup for light backgrounds (header). */
export function BrandLockup({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/property-companion-horizontal.svg"
      alt="Property Companion — The Mow & Snow Company"
      width={560}
      height={150}
      priority={priority}
      // SVG: skip the image optimizer rather than opening dangerouslyAllowSVG.
      unoptimized
      className={className ?? 'h-14 w-auto'}
    />
  );
}

/**
 * The lit-window house, inlined so it can take `currentColor` on navy
 * backgrounds (footer, hero, emails-in-the-browser).
 */
export function BrandIcon({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className ?? 'h-10 w-10'} role="img" aria-label={title ?? 'Property Companion'}>
      <circle cx="60" cy="69" r="21" fill="#b0722a" opacity="0.25" />
      <rect x="79" y="30" width="9" height="16" fill="currentColor" />
      <path
        d="M18,58 L60,22 L102,58"
        fill="none"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M28,54 L28,92 M92,54 L92,92" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
      <rect x="47" y="56" width="26" height="26" rx="4" fill="#b0722a" />
      <path d="M24,96 L96,96" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}
