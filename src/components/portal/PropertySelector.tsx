import Link from 'next/link';
import type { Property } from '@/types/domain';
import { cn } from '@/lib/cn';

/**
 * Only shown when the viewer has more than one property — a client with a
 * house and a cottage, or a family member linked to both parents' places.
 * Plain links, so it works with JavaScript off and reads well to a screen
 * reader.
 */
export function PropertySelector({
  properties,
  selectedId,
  basePath,
}: {
  properties: Property[];
  selectedId: string;
  basePath: string;
}) {
  if (properties.length < 2) return null;

  return (
    <nav aria-label="Choose a property" className="mb-6">
      <ul className="flex flex-wrap gap-2">
        {properties.map((property) => {
          const active = property.id === selectedId;
          return (
            <li key={property.id}>
              <Link
                href={`${basePath}?p=${property.id}`}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'inline-flex min-h-[52px] items-center rounded-card border-2 px-4 font-sans text-[17px] font-bold',
                  active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:bg-amber-lt',
                )}
              >
                {property.address}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
