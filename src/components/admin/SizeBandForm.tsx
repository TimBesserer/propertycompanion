'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { SizeBandChoice } from '@/components/admin/SizeBandChoice';
import { updatePropertySizeBand, type ScheduleActionState } from '@/lib/actions/schedule';
import type { SizeBandId } from '@/lib/constants';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" disabled={pending}>
      {pending ? 'Saving…' : 'Save band'}
    </Button>
  );
}

/** Band on the member page. Editing it corrects the record; it never reprices. */
export function SizeBandForm({ propertyId, current }: { propertyId: string; current: SizeBandId }) {
  const [state, formAction] = useActionState<ScheduleActionState, FormData>(updatePropertySizeBand, { ok: false });
  const [band, setBand] = useState<SizeBandId>(current);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="propertyId" value={propertyId} />
      <SizeBandChoice name="size_band" value={band} onChange={setBand} idPrefix={`prop-${propertyId}`} />
      {state.message ? (
        <p
          className="rounded-card border-2 border-line bg-amber-lt p-3 font-sans font-bold text-navy"
          role="status"
        >
          {state.message}
        </p>
      ) : null}
      <Submit />
    </form>
  );
}
