'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { inviteFamilyMember, type PortalActionState } from '@/app/(portal)/portal/actions';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Sending…' : 'Send the invitation'}
    </Button>
  );
}

export function InviteFamilyForm({ propertyId }: { propertyId: string }) {
  const [state, formAction] = useActionState<PortalActionState, FormData>(inviteFamilyMember, { ok: false });

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="propertyId" value={propertyId} />

      {state.message ? (
        <p
          className={
            state.ok
              ? 'rounded-card border-2 border-amber bg-amber-lt p-4 font-sans font-bold text-navy'
              : 'rounded-card border-2 border-[#8a1f1f] p-4 font-sans font-bold text-[#8a1f1f]'
          }
          role={state.ok ? 'status' : 'alert'}
        >
          {state.message}
        </p>
      ) : null}

      <div>
        <Label htmlFor="family-name" hint="Optional — so we can address the email properly.">
          Their name
        </Label>
        <Input id="family-name" name="name" autoComplete="name" className="mt-2" />
      </div>

      <div>
        <Label htmlFor="family-email" hint="They’ll sign in with this address. No password needed.">
          Their email address
        </Label>
        <Input id="family-email" name="email" type="email" inputMode="email" required className="mt-2" />
      </div>

      <Submit />
    </form>
  );
}
