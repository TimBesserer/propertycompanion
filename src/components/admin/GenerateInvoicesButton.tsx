'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { generateEtransferInvoices, type BillingActionState } from '@/lib/actions/billing';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="navy" disabled={pending}>
      {pending ? 'Generating…' : 'Generate this month’s e-transfer invoices'}
    </Button>
  );
}

export function GenerateInvoicesButton({ defaultPeriod }: { defaultPeriod: string }) {
  const [state, formAction] = useActionState<BillingActionState, FormData>(generateEtransferInvoices, { ok: false });

  return (
    <form action={formAction} className="space-y-3">
      <div>
        <Label htmlFor="periodLabel" hint="The month just worked. Safe to press twice — it skips ones already made.">
          Period
        </Label>
        <Input id="periodLabel" name="periodLabel" defaultValue={defaultPeriod} className="mt-1 max-w-xs" />
      </div>
      <Submit />
      {state.message ? (
        <p className="font-sans font-bold text-navy" role="status">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
