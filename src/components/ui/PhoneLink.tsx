import { BUSINESS } from '@/lib/constants';
import { cn } from '@/lib/cn';

/**
 * The phone number, everywhere. One constant, one component — prompt 10 greps
 * for the placeholder and this is the only place it renders from.
 */
export function PhoneLink({
  className,
  label,
  showHours,
}: {
  className?: string;
  label?: string;
  showHours?: boolean;
}) {
  return (
    <span className={cn('font-sans', className)}>
      {/* The base `a { color: navy }` rule would beat a colour class on the
          wrapper and paint the number navy-on-navy in the footer and every navy
          band. When the caller sets a colour, the link inherits it. */}
      <a
        href={BUSINESS.phoneHref}
        className={cn(
          'font-bold underline decoration-2 underline-offset-4 hover:no-underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber',
          className && 'text-inherit',
        )}
      >
        {label ?? BUSINESS.phone}
      </a>
      {/* Inherits the surrounding colour at full strength: this renders on
          white panels and on navy ones, and both a hard-coded slate and a
          dimmed slate-on-slate fall under the AA contrast floor. */}
      {showHours ? <span> · {BUSINESS.hours}</span> : null}
    </span>
  );
}

/** Big, obvious "call us" button — used in headers and on error states. */
export function PhoneButton({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <a
      href={BUSINESS.phoneHref}
      className={cn(
        'inline-flex min-h-[52px] items-center justify-center gap-2 rounded-card bg-amber-deep px-5 py-3',
        'font-sans text-[18px] font-bold text-white hover:bg-[#7a4e12]',
        'focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-navy',
        className,
      )}
    >
      <PhoneGlyph />
      <span className={compact ? 'sr-only sm:not-sr-only' : ''}>{BUSINESS.phone}</span>
    </a>
  );
}

function PhoneGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25c1.1.37 2.3.57 3.6.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.6a1 1 0 01-.25 1l-2.22 2.2z" />
    </svg>
  );
}
