'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { openBillingPortal } from '@/lib/actions/billing';

/** Sends the member to Stripe's own billing portal — we never touch card data. */
export function UpdateCardButton({ membershipId }: { membershipId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div>
      <Button
        variant="navy"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const data = new FormData();
            data.set('membershipId', membershipId);
            const result = await openBillingPortal(data);
            if (result.ok && result.message) window.location.href = result.message;
            else setError(result.message ?? 'That didn’t open.');
          })
        }
      >
        {isPending ? 'Opening…' : 'Update the card'}
      </Button>

      {error ? (
        <p className="mt-3 font-sans font-bold text-[#8a1f1f]" role="alert">
          {error} <PhoneLink />
        </p>
      ) : null}
    </div>
  );
}
