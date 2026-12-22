'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { addClient, convertLeadToMember, type AdminActionState } from '@/app/(admin)/admin/leads/actions';
import { SizeBandChoice } from '@/components/admin/SizeBandChoice';
import { bandAdderCents, TIERS, type SizeBandId, type TierId } from '@/lib/constants';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} fullWidth>
      {pending ? 'Creating…' : 'Create the client'}
    </Button>
  );
}

export type ConvertLeadDefaults = {
  /** Omit to add a client directly, with no lead behind it. */
  leadId?: string;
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
  const [state, formAction] = useActionState<AdminActionState, FormData>(
    defaults.leadId ? convertLeadToMember : addClient,
    { ok: false },
  );
  const key = defaults.leadId ?? 'new';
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
          <Input id={`ph-${key}`} name="phone" defaultValue={defaults.phone} required className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor={`em-${key}`} hint="Leave blank for a phone-only client — you can add it later.">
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
          <Select
            id={`ty-${key}`}
            name="property_type"
            defaultValue={defaults.tier === 'cottage_watch' ? 'cottage' : 'home'}
            className="mt-1"
          >
            <option value="home">Home</option>
            <option value="cottage">Cottage</option>
          </Select>
        </div>
        <div>
          <Label htmlFor={`ti-${key}`}>Tier</Label>
          <Select
            id={`ti-${key}`}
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
            <SizeBandChoice name="size_band" value={band} onChange={onBandChange} idPrefix={key} />
          </div>
        )}
        <div>
          <Label htmlFor={`pr-${key}`} hint="Dollars per month, before HST.">
            Monthly price
          </Label>
          <Input
            id={`pr-${key}`}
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

      {defaults.leadId ? (
        <p className="text-slate">
          Creates a <strong>pending</strong> membership. Nothing is charged. Set it to active on the member page when
          service starts.
        </p>
      ) : (
        <div>
          <Label htmlFor="st-new" hint="Visits can only be booked for active clients.">
            Status
          </Label>
          <Select id="st-new" name="status" defaultValue="active" className="mt-1">
            <option value="active">Active (service has started)</option>
            <option value="pending">Pending (signed up, not started)</option>
          </Select>
        </div>
      )}

      <Submit />
    </form>
  );
}
