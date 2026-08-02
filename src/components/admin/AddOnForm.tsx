'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { createAddOnJob, type AddOnActionState } from '@/lib/actions/addons';
import { ADD_ONS } from '@/lib/constants';

const JOB_TYPES = [
  { value: 'handyman', label: 'Handyman' },
  { value: 'junk', label: 'Junk / downsizing run' },
  { value: 'christmas_lights', label: 'Christmas lights' },
  { value: 'gutter_guards', label: 'Eavestrough guards' },
  { value: 'other', label: 'Something else' },
];

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="navy" disabled={pending}>
      {pending ? 'Saving…' : 'Log the job'}
    </Button>
  );
}

/** Amounts prefill from the price list so nobody has to remember $75/hr. */
export function AddOnForm({ properties }: { properties: { id: string; address: string }[] }) {
  const [state, formAction] = useActionState<AddOnActionState, FormData>(createAddOnJob, { ok: false });
  const [jobType, setJobType] = useState('handyman');
  const [hours, setHours] = useState('1');
  const [amount, setAmount] = useState(String(ADD_ONS.handyman.hourlyCents / 100));

  function recalc(nextType: string, nextHours: string) {
    if (nextType === 'handyman') {
      const h = Math.max(ADD_ONS.handyman.minimumHours, Number(nextHours) || 0);
      setAmount(String((h * ADD_ONS.handyman.hourlyCents) / 100));
    } else if (nextType === 'junk') {
      setAmount(String(ADD_ONS.junk.loads[0].cents / 100));
    } else if (nextType === 'christmas_lights') {
      setAmount(String(ADD_ONS.christmas_lights.fromCents / 100));
    }
  }

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="property_id">Member</Label>
        <Select id="property_id" name="property_id" required className="mt-1">
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.address}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="job_type">Job</Label>
          <Select
            id="job_type"
            name="job_type"
            value={jobType}
            onChange={(e) => {
              setJobType(e.target.value);
              recalc(e.target.value, hours);
            }}
            className="mt-1"
          >
            {JOB_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="hours" hint="One-hour minimum on handyman.">
            Hours
          </Label>
          <Input
            id="hours"
            name="hours"
            type="number"
            step={0.5}
            min={0}
            value={hours}
            onChange={(e) => {
              setHours(e.target.value);
              recalc(jobType, e.target.value);
            }}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="amount_dollars" hint="Before HST.">
            Amount
          </Label>
          <Input
            id="amount_dollars"
            name="amount_dollars"
            type="number"
            step={1}
            min={0}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="mt-1"
          />
        </div>
      </div>

      {jobType === 'junk' ? (
        <div className="rounded-card bg-amber-lt p-4">
          <p className="font-sans font-bold text-navy">Load prices</p>
          <ul className="mt-2 flex flex-wrap gap-4">
            {ADD_ONS.junk.loads.map((load) => (
              <li key={load.label}>
                <button
                  type="button"
                  onClick={() => setAmount(String(load.cents / 100))}
                  className="min-h-[52px] rounded-card border-2 border-navy px-4 font-sans font-bold text-navy"
                >
                  {load.label} — ${load.cents / 100}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <Label htmlFor="description">What is it?</Label>
        <Textarea id="description" name="description" className="mt-1" />
      </div>

      <div>
        <Label htmlFor="scheduled_for">When (optional)</Label>
        <Input id="scheduled_for" name="scheduled_for" type="date" className="mt-1 max-w-xs" />
      </div>

      <Submit />

      {state.message ? (
        <p
          className={state.ok ? 'font-sans font-bold text-navy' : 'font-sans font-bold text-[#8a1f1f]'}
          role={state.ok ? 'status' : 'alert'}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
