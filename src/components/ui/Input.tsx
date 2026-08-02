import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const field =
  'w-full rounded-card border-2 border-line bg-white px-4 py-3 text-[19px] text-ink ' +
  'min-h-[56px] placeholder:text-slate focus:border-navy focus:outline focus:outline-4 ' +
  'focus:outline-offset-1 focus:outline-amber';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(field, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(field, 'min-h-[140px]', className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <select className={cn(field, className)} {...props}>
      {children}
    </select>
  );
}
