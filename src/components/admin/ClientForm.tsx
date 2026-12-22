'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { addClient, convertLeadToMember, type AdminActionState } from '@/app/(admin)/admin/leads/actions';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} fullWidth>
      {pending ? 'Saving…' : 'Add the client'}
    </Button>
  );
}

export type ClientFormDefaults = {
  /** Set when converting a website lead; omit to add a client by hand. */
  leadId?: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  area: 'soo' | 'st_joseph';
};

/**
 * A client is a person and a property, plus free-form notes about the
 * arrangement. No tiers or rates here: what we offer is still being worked out.
 */
export function ClientForm({ defaults }: { defaults: ClientFormDefaults }) {
  const [state, formAction] = useActionState<AdminActionState, FormData>(
    defaults.leadId ? convertLeadToMember : addClient,
    { ok: false },
  );
  const key = defaults.leadId ?? 'new';

  if (state.ok) {
    return (
      <p className="rounded-card border-2 border-amber bg-amber-lt p-4 font-sans font-bold text-navy" role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {defaults.leadId ? <input type="hidden" name="leadId" value={defaults.leadId} /> : null}

      {state.message ? (
        <p className="rounded-card border-2 border-[#8a1f1f] p-3 font-sans font-bold text-[#8a1f1f]" role="alert">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor={`fn-${key}`}>Client name</Label>
          <Input id={`fn-${key}`} name="full_name" defaultValue={defaults.fullName} required className="mt-1" />
        </div>
        <div>
          <Label htmlFor={`ph-${key}`}>Phone</Label>
          <Input id={`ph-${key}`} name="phone" type="tel" defaultValue={defaults.phone} required className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor={`em-${key}`} hint="Visit reports go here. Leave blank for a phone-only client.">
            Email
          </Label>
          <Input id={`em-${key}`} name="email" type="email" defaultValue={defaults.email} className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor={`ad-${key}`}>Property address</Label>
          <Input id={`ad-${key}`} name="address" defaultValue={defaults.address} required className="mt-1" />
        </div>
        <div>
          <Label htmlFor={`ar-${key}`}>Area</Label>
          <Select id={`ar-${key}`} name="area" defaultValue={defaults.area} className="mt-1">
            <option value="soo">Sault Ste. Marie</option>
            <option value="st_joseph">St. Joseph Island</option>
          </Select>
        </div>
        <div>
          <Label htmlFor={`ty-${key}`}>Property type</Label>
          <Select id={`ty-${key}`} name="property_type" defaultValue="home" className="mt-1">
            <option value="home">Home</option>
            <option value="cottage">Cottage</option>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label
            htmlFor={`sn-${key}`}
            hint="Anything about the arrangement. For example: weekly visit starting Jan 5, or every two weeks."
          >
            Service notes
          </Label>
          <Textarea id={`sn-${key}`} name="service_notes" className="mt-1" />
        </div>
      </div>

      <Submit />
    </form>
  );
}
