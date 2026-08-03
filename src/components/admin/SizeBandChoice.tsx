'use client';

import { SIZE_BANDS, type SizeBandId } from '@/lib/constants';
import { formatCentsShort } from '@/lib/money';
import { cn } from '@/lib/cn';

/** "Large · +$25/mo" — the adder is flat and monthly, so say so on the button. */
export function bandButtonLabel(band: (typeof SIZE_BANDS)[number]): string {
  return band.adderCents === 0 ? band.label : `${band.label} · +${formatCentsShort(band.adderCents)}/mo`;
}

/**
 * A radio group wearing buttons. The GM taps this on a phone, so every target
 * is full-width and tall; the definition sits under the label because nobody
 * remembers which lot is "large".
 */
export function SizeBandChoice({
  name,
  value,
  onChange,
  idPrefix,
}: {
  name: string;
  value: SizeBandId;
  onChange: (next: SizeBandId) => void;
  idPrefix: string;
}) {
  return (
    <fieldset>
      <legend className="font-sans text-[17px] font-bold text-navy">Lot size band</legend>
      <p className="mt-1 text-slate">Set once, at the quote. It adds a flat monthly amount to the tier price.</p>
      <div className="mt-2 space-y-2">
        {SIZE_BANDS.map((band) => {
          const id = `${idPrefix}-band-${band.id}`;
          const selected = value === band.id;
          return (
            <label
              key={band.id}
              htmlFor={id}
              className={cn(
                'flex min-h-[64px] cursor-pointer items-start gap-3 rounded-card border-2 p-4',
                selected ? 'border-amber bg-amber-lt' : 'border-line bg-white',
              )}
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={band.id}
                checked={selected}
                onChange={() => onChange(band.id)}
                className="mt-1 h-6 w-6 accent-[#b0722a]"
              />
              <span>
                <span className="block font-sans text-[17px] font-bold text-navy">{bandButtonLabel(band)}</span>
                <span className="block text-slate">{band.definition}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
