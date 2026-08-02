'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Label, FieldError } from '@/components/ui/Label';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { submitContactMessage, type LeadFormState } from '@/lib/actions/leads';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" fullWidth disabled={pending}>
      {pending ? 'Sending…' : 'Send my message'}
    </Button>
  );
}

/** Same pipeline as /reserve — one lead table, one staff notification. */
export function ContactForm() {
  const [state, formAction] = useActionState<LeadFormState, FormData>(submitContactMessage, { ok: false });

  if (state.ok) {
    return (
      <div className="mt-5 rounded-card border-2 border-amber bg-amber-lt p-6">
        <h3 className="text-2xl">Got it — thank you.</h3>
        <p className="mt-3">
          We’ll call you back today, usually within the hour. If it’s urgent, ring us instead and you’ll get a person.
        </p>
        <p className="mt-4 text-xl">
          <PhoneLink showHours />
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-5 space-y-6" noValidate>
      {state.formError ? (
        <div className="rounded-card border-2 border-[#8a1f1f] bg-white p-5" role="alert">
          <p className="font-sans font-bold text-[#8a1f1f]">{state.formError}</p>
          <p className="mt-3 text-2xl">
            <PhoneLink />
          </p>
        </div>
      ) : null}

      <div aria-hidden="true" className="absolute h-0 w-0 overflow-hidden">
        <label htmlFor="contact-company">Company</label>
        <input id="contact-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <Label htmlFor="contact-name">Your name</Label>
        <Input id="contact-name" name="name" autoComplete="name" required className="mt-2" />
        <FieldError>{state.fieldErrors?.name}</FieldError>
      </div>

      <div>
        <Label htmlFor="contact-phone">Phone number</Label>
        <Input
          id="contact-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          className="mt-2"
        />
        <FieldError>{state.fieldErrors?.phone}</FieldError>
      </div>

      <div>
        <Label htmlFor="contact-email" hint="Optional.">
          Email address
        </Label>
        <Input id="contact-email" name="email" type="email" inputMode="email" autoComplete="email" className="mt-2" />
        <FieldError>{state.fieldErrors?.email}</FieldError>
      </div>

      <div>
        <Label htmlFor="contact-message">What do you need?</Label>
        <Textarea id="contact-message" name="message" required className="mt-2" />
        <FieldError>{state.fieldErrors?.message}</FieldError>
      </div>

      <SubmitButton />
    </form>
  );
}
