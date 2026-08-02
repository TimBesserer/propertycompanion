'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { requestCancellation, type PortalActionState } from '@/app/(portal)/portal/actions';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" disabled={pending}>
      {pending ? 'Sending…' : 'Ask us to stop'}
    </Button>
  );
}

/**
 * One button, no retention flow, no "are you sure you want to lose all these
 * benefits". The reason box is optional and says so.
 */
export function CancelRequestForm({ membershipId }: { membershipId: string }) {
  const [state, formAction] = useActionState<PortalActionState, FormData>(requestCancellation, { ok: false });

  if (state.ok) {
    return (
      <div className="rounded-card border-2 border-amber bg-amber-lt p-6" role="status">
        <p className="text-lg">{state.message}</p>
        <p className="mt-3 text-xl">
          <PhoneLink showHours />
        </p>
      </div>
    );
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="membershipId" value={membershipId} />

      {state.message ? (
        <p className="mb-4 rounded-card border-2 border-[#8a1f1f] p-4 font-sans font-bold text-[#8a1f1f]" role="alert">
          {state.message}
        </p>
      ) : null}

      <Label htmlFor="cancel-reason" hint="Optional. It helps us, but you don’t owe us an explanation.">
        Anything you’d like to tell us?
      </Label>
      <Textarea id="cancel-reason" name="reason" className="mt-2" />

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Submit />
        <span>
          or just call <PhoneLink />
        </span>
      </div>
    </form>
  );
}
