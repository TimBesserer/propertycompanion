import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'amber' | 'navy' | 'ghost' | 'danger';
type Size = 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-card font-sans font-bold text-center ' +
  'transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 ' +
  'focus-visible:outline-amber disabled:opacity-60 disabled:cursor-not-allowed';

const variants: Record<Variant, string> = {
  amber: 'bg-amber-deep text-white hover:bg-[#7a4e12] border border-transparent',
  navy: 'bg-navy text-white hover:bg-navy-dark border border-transparent',
  ghost: 'bg-transparent text-navy border-2 border-navy hover:bg-navy hover:text-white',
  danger: 'bg-white text-[#8a1f1f] border-2 border-[#8a1f1f] hover:bg-[#8a1f1f] hover:text-white',
};

// Tap targets stay large — gloves-off-in-a-truck and 80-year-old-thumb both.
const sizes: Record<Size, string> = {
  md: 'px-6 py-3 text-[18px] min-h-[52px]',
  lg: 'px-8 py-4 text-[20px] min-h-[60px]',
};

export type ButtonProps = {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  children: ReactNode;
};

export function Button({
  variant = 'amber',
  size = 'md',
  fullWidth,
  className,
  children,
  ...props
}: ButtonProps & ComponentProps<'button'>) {
  return (
    <button className={cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'amber',
  size = 'md',
  fullWidth,
  className,
  children,
  ...props
}: ButtonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className)} {...props}>
      {children}
    </Link>
  );
}
