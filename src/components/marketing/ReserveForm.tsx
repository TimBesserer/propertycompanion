'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Label, FieldError } from '@/components/ui/Label';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { submitReservation, type LeadFormState } from '@/lib/actions/leads';
import { AREA_OPTIONS, SERVICE_OPTIONS, type CurrentServiceValue } from '@/lib/schemas/lead-options';
import { BUSINESS } from '@/lib/constants';

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" fullWidth disabled={pending}>
      {pending ? 'Sending…' : label}
    </Button>
  );
}

export function ReserveForm({
  defaultService,
  forParents = false,
  waitlist,
}: {
  defaultService: CurrentServiceValue;
  /** Tick the "it's my parents' place" box on arrival (links from /families). */
  forParents?: boolean;
  waitlist: boolean;
}) {
  const [state, formAction] = useActionState<LeadFormState, FormData>(submitReservation, { ok: false });
  const [service, setService] = useState<string>(defaultService);
  const [parents, setParents] = useState<boolean>(forParents);

  if (state.ok) {
    return (
      <div className="rounded-card border-2 border-amber bg-amber-lt p-8">
        <h2 className="text-3xl">You’re on the list.</h2>
        <p className="mt-4 text-lg">
          {waitlist
            ? 'You’re first on the list. We’ll call you as soon as a spot opens.'
            : 'We’ll call you within a day — usually within the hour.'}
        </p>
        <h3 className="mt-7 font-sans text-xl">What happens next</h3>
        <ol className="mt-3 space-y-3">
          <li className="relative pl-8">
            <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
              1
            </span>
            We take a quick look at the property — satellite first, then a drive-by.
          </li>
          <li className="relative pl-8">
            <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
              2
            </span>
            We call you with your price and agree a schedule. Nothing is charged today.
          </li>
          <li className="relative pl-8">
            <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
              3
            </span>
            We sort out the keys, and you get our names, faces and phone number, so you know who’s at the house.
          </li>
        </ol>
        <p className="mt-7 text-xl">
          Anything at all, any time: <PhoneLink showHours />
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="rounded-card border border-line bg-white p-7" noValidate>
      {state.formError ? (
        <div className="mb-6 rounded-card border-2 border-[#8a1f1f] bg-white p-5" role="alert">
          <p className="font-sans font-bold text-[#8a1f1f]">{state.formError}</p>
          <p className="mt-3 text-2xl">
            <PhoneLink />
          </p>
        </div>
      ) : null}

      {/* Honeypot — visually hidden, never announced, humans never fill it. */}
      <div aria-hidden="true" className="absolute h-0 w-0 overflow-hidden">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="space-y-6">
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" autoComplete="name" required className="mt-2" />
          <FieldError>{state.fieldErrors?.name}</FieldError>
        </div>

        <div>
          <Label htmlFor="phone" hint="This is how we’ll reach you.">
            Phone number
          </Label>
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required className="mt-2" />
          <FieldError>{state.fieldErrors?.phone}</FieldError>
        </div>

        <div>
          <Label htmlFor="email" hint="This is where the photo reports go. Leave it blank if you’d rather we just phone.">
            Email address
          </Label>
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" className="mt-2" />
          <FieldError>{state.fieldErrors?.email}</FieldError>
        </div>

        <div>
          <Label htmlFor="address">Property address</Label>
          <Input id="address" name="address" autoComplete="street-address" required className="mt-2" />
          <FieldError>{state.fieldErrors?.address}</FieldError>
        </div>

        <div>
          <Label htmlFor="area">Where is it?</Label>
          <Select id="area" name="area" required className="mt-2" defaultValue="soo">
            {AREA_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <FieldError>{state.fieldErrors?.area}</FieldError>
        </div>

        <div>
          <Label htmlFor="service_interest">What do you need?</Label>
          <Select
            id="service_interest"
            name="service_interest"
            className="mt-2"
            value={service}
            onChange={(e) => setService(e.target.value)}
          >
            {SERVICE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <FieldError>{state.fieldErrors?.service_interest}</FieldError>
        </div>

        <div>
          <label htmlFor="for_parents" className="flex min-h-[52px] cursor-pointer items-center gap-4 font-sans text-[18px] font-bold text-navy">
            <input
              id="for_parents"
              type="checkbox"
              className="h-7 w-7 shrink-0 accent-navy"
              checked={parents}
              onChange={(e) => setParents(e.target.checked)}
            />
            It’s my parents’ place, not mine
          </label>
        </div>

        {parents ? (
          <div className="rounded-card bg-amber-lt p-5">
            <p className="font-sans font-bold text-navy">About your parents’ place</p>
            <div className="mt-4">
              <Label htmlFor="parents_address" hint="If it’s different from the address above.">
                Your parents’ address
              </Label>
              <Input id="parents_address" name="parents_address" className="mt-2" />
            </div>
            <div className="mt-4">
              <Label htmlFor="parents_contact" hint="Or tell us to deal only with you — that’s common and fine.">
                Best way to reach them, if we should
              </Label>
              <Input id="parents_contact" name="parents_contact" className="mt-2" />
            </div>
          </div>
        ) : null}

        <div>
          <Label htmlFor="heard_from">How did you hear about us?</Label>
          <Input id="heard_from" name="heard_from" className="mt-2" />
        </div>

        <div>
          <Label htmlFor="notes" hint="When you’re away, a lockbox, a gate that sticks — anything we should know.">
            Anything else?
          </Label>
          <Textarea id="notes" name="notes" className="mt-2" />
        </div>

        <SubmitButton label={waitlist ? 'Put me on the spring list' : 'Request my spot'} />

        <p className="text-center text-slate">
          Or just call or text <PhoneLink /> and we’ll sort it out in five minutes. We reply the same day, usually
          within the hour — {BUSINESS.hours}.
        </p>
      </div>
    </form>
  );
}
