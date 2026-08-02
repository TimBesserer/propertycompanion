'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { attachCardBilling, attachEtransferBilling, type BillingActionState } from '@/lib/actions/billing';

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="navy" disabled={pending}>
      {pending ? 'Working…' : label}
    </Button>
  );
}

/**
 * Two rails, side by side, chosen per member. Card sends a hosted setup link
 * so the kid in Toronto can put the card in; e-transfer creates no Stripe
 * objects at all.
 */
export function AttachBilling({ membershipId, current }: { membershipId: string; current: string | null }) {
  const [cardState, cardAction] = useActionState<BillingActionState, FormData>(attachCardBilling, { ok: false });
  const [etState, etAction] = useActionState<BillingActionState, FormData>(attachEtransferBilling, { ok: false });
  const message = cardState.message ?? etState.message;
  const ok = cardState.ok || etState.ok;

  return (
    <div>
      <p className="text-slate">
        {current === 'card'
          ? 'Currently on card billing.'
          : current === 'etransfer'
            ? 'Currently on e-transfer.'
            : 'No billing method attached yet.'}
      </p>

      <div className="mt-3 flex flex-wrap gap-3">
        <form action={cardAction}>
          <input type="hidden" name="membershipId" value={membershipId} />
          <Submit label="Set up card billing" />
        </form>
        <form action={etAction}>
          <input type="hidden" name="membershipId" value={membershipId} />
          <Submit label="Put them on e-transfer" />
        </form>
      </div>

      {message ? (
        <p
          className={
            ok
              ? 'mt-3 rounded-card border-2 border-amber bg-amber-lt p-4 font-sans font-bold text-navy'
              : 'mt-3 rounded-card border-2 border-[#8a1f1f] p-4 font-sans font-bold text-[#8a1f1f]'
          }
          role={ok ? 'status' : 'alert'}
        >
          {message}
        </p>
      ) : null}

      <p className="mt-3 text-slate">
        Card billing anchors the first charge to the 1st of next month, after a month of work. Nothing is charged today,
        ever.
      </p>
    </div>
  );
}
