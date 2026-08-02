'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { bulkCreateVisits, type ScheduleActionState } from '@/lib/actions/schedule';

const TYPES = [
  { value: 'mow', label: 'Lawn cut' },
  { value: 'fertilize', label: 'Fertilizer and overseeding' },
  { value: 'leaf_cleanup', label: 'Leaf cleanup' },
  { value: 'eavestrough', label: 'Eavestroughs' },
  { value: 'cottage_check', label: 'Cottage check' },
  { value: 'snow', label: 'Snow (one-off — use Dispatch for storms)' },
  { value: 'other', label: 'Something else' },
];

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="navy" disabled={pending}>
      {pending ? 'Booking…' : 'Book them all'}
    </Button>
  );
}

/** "Leaf cleanup for all home members, week of Oct 26" in four fields. */
export function BulkVisitForm() {
  const [state, formAction] = useActionState<ScheduleActionState, FormData>(bulkCreateVisits, { ok: false });

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="visit_type">Job</Label>
          <Select id="visit_type" name="visit_type" className="mt-1">
            {TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="audience">Who</Label>
          <Select id="audience" name="audience" defaultValue="home" className="mt-1">
            <option value="home">All home members</option>
            <option value="seasons_plus">Seasons+ only</option>
            <option value="cottage">Cottage Watch only</option>
            <option value="all">Everyone</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="scheduled_for">Date</Label>
          <Input id="scheduled_for" name="scheduled_for" type="date" required className="mt-1" />
        </div>
      </div>

      <Submit />

      {state.message ? (
        <p
          className={state.ok ? 'font-sans font-bold text-navy' : 'font-sans font-bold text-[#8a1f1f]'}
          role={state.ok ? 'status' : 'alert'}
        >
          {state.message}
        </p>
      ) : null}

      <p className="text-slate">Safe to press twice — properties that already have that job booked are skipped.</p>
    </form>
  );
}
