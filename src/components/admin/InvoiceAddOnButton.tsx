'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { invoiceAddOnJob, type BillingActionState } from '@/lib/actions/billing';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Invoicing…' : 'Invoice it'}
    </Button>
  );
}

export function InvoiceAddOnButton({ jobId }: { jobId: string }) {
  const [state, formAction] = useActionState<BillingActionState, FormData>(invoiceAddOnJob, { ok: false });

  return (
    <div>
      <form action={formAction}>
        <input type="hidden" name="jobId" value={jobId} />
        <Submit />
      </form>
      {state.message ? (
        <p
          className={state.ok ? 'mt-2 font-sans font-bold text-navy' : 'mt-2 font-sans font-bold text-[#8a1f1f]'}
          role={state.ok ? 'status' : 'alert'}
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
