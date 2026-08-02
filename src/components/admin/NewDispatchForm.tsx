'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { createDispatch, type DispatchActionState } from '@/lib/actions/dispatch';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" fullWidth disabled={pending}>
      {pending ? 'Starting the route…' : 'Start the route'}
    </Button>
  );
}

/** The storm button. Two fields and one big press. */
export function NewDispatchForm({ today }: { today: string }) {
  const [state, formAction] = useActionState<DispatchActionState, FormData>(createDispatch, { ok: false });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="event_date">Date</Label>
        <Input id="event_date" name="event_date" type="date" defaultValue={today} required className="mt-1" />
      </div>
      <div>
        <Label htmlFor="trigger_note" hint="What set it off — this goes in the log, not to clients.">
          Trigger
        </Label>
        <Input id="trigger_note" name="trigger_note" placeholder="7 cm overnight" className="mt-1" />
      </div>

      <Submit />

      {state.message ? (
        <p className="font-sans font-bold text-[#8a1f1f]" role="alert">
          {state.message}
        </p>
      ) : null}

      <p className="text-slate">
        Creates a snow visit for every active home member, in route order, and marks them dispatched.
      </p>
    </form>
  );
}
