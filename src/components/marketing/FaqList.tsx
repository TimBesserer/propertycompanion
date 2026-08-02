import type { Faq } from '@/lib/faq';

/** Native <details> — no client JS, works with a screen reader out of the box. */
export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="mx-auto max-w-3xl">
      {items.map((item) => (
        <details key={item.q} className="mb-3 rounded-card border border-line bg-white">
          <summary className="cursor-pointer px-5 py-4 font-sans text-lg font-bold text-navy">{item.q}</summary>
          <p className="px-5 pb-5">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
