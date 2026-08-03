'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { convertLeadToMember, type AdminActionState } from '@/app/(admin)/admin/leads/actions';
import { SizeBandChoice } from '@/components/admin/SizeBandChoice';
import { bandAdderCents, TIERS, type SizeBandId, type TierId } from '@/lib/constants';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} fullWidth>
      {pending ? 'Creating…' : 'Create the member'}
    </Button>
  );
}

export type ConvertLeadDefaults = {
  leadId: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  area: 'soo' | 'st_joseph';
  tier: TierId;
};

/** Tier base + the flat band adder. Cottage Watch has no band. */
function prefillDollars(tier: TierId, band: SizeBandId): string {
  const base = TIERS.find((t) => t.id === tier)?.monthlyCents ?? 14500;
  const adder = tier === 'cottage_watch' ? 0 : bandAdderCents(band);
  return String((base + adder) / 100);
}

/**
 * Prefills from the tier defaults but every field stays editable — quotes vary
 * by driveway, and the founding rate we shook hands on is the one that counts.
 */
export function ConvertLeadForm({ defaults }: { defaults: ConvertLeadDefaults }) {
  const [state, formAction] = useActionState<AdminActionState, FormData>(convertLeadToMember, { ok: false });
  const [tier, setTier] = useState<TierId>(defaults.tier);
  const [band, setBand] = useState<SizeBandId>('standard');
  const [price, setPrice] = useState<string>(prefillDollars(defaults.tier, 'standard'));

  function onTierChange(next: TierId) {
    setTier(next);
    setPrice(prefillDollars(next, band));
  }

  function onBandChange(next: SizeBandId) {
    setBand(next);
    setPrice(prefillDollars(tier, next));
  }

  if (state.ok) {
    return (
      <p className="rounded-card border-2 border-amber bg-amber-lt p-4 font-sans font-bold text-navy" role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="leadId" value={defaults.leadId} />

      {state.message ? (
        <p className="rounded-card border-2 border-[#8a1f1f] p-3 font-sans font-bold text-[#8a1f1f]" role="alert">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor={`fn-${defaults.leadId}`}>Client name</Label>
          <Input id={`fn-${defaults.leadId}`} name="full_name" defaultValue={defaults.fullName} required className="mt-1" />
        </div>
        <div>
          <Label htmlFor={`ph-${defaults.leadId}`}>Phone</Label>
          <Input id={`ph-${defaults.leadId}`} name="phone" defaultValue={defaults.phone} required className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor={`em-${defaults.leadId}`} hint="Leave blank for a phone-only client — you can add it later.">
            Email
          </Label>
          <Input id={`em-${defaults.leadId}`} name="email" type="email" defaultValue={defaults.email} className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor={`ad-${defaults.leadId}`}>Property address</Label>
          <Input id={`ad-${defaults.leadId}`} name="address" defaultValue={defaults.address} required className="mt-1" />
        </div>
        <div>
          <Label htmlFor={`ar-${defaults.leadId}`}>Area</Label>
          <Select id={`ar-${defaults.leadId}`} name="area" defaultValue={defaults.area} className="mt-1">
            <option value="soo">Sault Ste. Marie</option>
            <option value="st_joseph">St. Joseph Island</option>
          </Select>
        </div>
        <div>
          <Label htmlFor={`ty-${defaults.leadId}`}>Property type</Label>
          <Select
            id={`ty-${defaults.leadId}`}
            name="property_type"
            defaultValue={defaults.tier === 'cottage_watch' ? 'cottage' : 'home'}
            className="mt-1"
          >
            <option value="home">Home</option>
            <option value="cottage">Cottage</option>
          </Select>
        </div>
        <div>
          <Label htmlFor={`ti-${defaults.leadId}`}>Tier</Label>
          <Select
            id={`ti-${defaults.leadId}`}
            name="tier"
            value={tier}
            onChange={(e) => onTierChange(e.target.value as TierId)}
            className="mt-1"
          >
            {TIERS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>
        {tier === 'cottage_watch' ? null : (
          <div className="sm:col-span-2">
            <SizeBandChoice name="size_band" value={band} onChange={onBandChange} idPrefix={defaults.leadId} />
          </div>
        )}
        <div>
          <Label htmlFor={`pr-${defaults.leadId}`} hint="Dollars per month, before HST.">
            Monthly price
          </Label>
          <Input
            id={`pr-${defaults.leadId}`}
            name="monthly_price_dollars"
            type="number"
            inputMode="decimal"
            min={1}
            step={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="mt-1"
          />
        </div>
      </div>

      <p className="text-slate">
        Creates a <strong>pending</strong> membership. Nothing is charged and no Stripe object is created — attach
        billing from the member page when they’re ready.
      </p>

      <Submit />
    </form>
  );
}
