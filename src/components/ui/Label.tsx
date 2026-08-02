import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Label({
  className,
  children,
  hint,
  ...props
}: ComponentProps<'label'> & { hint?: ReactNode }) {
  return (
    <label className={cn('block font-sans text-[18px] font-bold text-navy', className)} {...props}>
      {children}
      {hint ? <span className="mt-1 block font-sans text-[16px] font-normal text-slate">{hint}</span> : null}
    </label>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mt-2 font-sans text-[17px] font-bold text-[#8a1f1f]" role="alert">
      {children}
    </p>
  );
}
