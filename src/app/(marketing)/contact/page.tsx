import type { Metadata } from 'next';
import { PhoneButton, PhoneLink } from '@/components/ui/PhoneLink';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Contact us',
  description:
    'Call or text Property Companion, 7am to 9pm, seven days a week. Serving Sault Ste. Marie and St. Joseph Island, Ontario.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <div className="py-12">
      <div className="container-pc max-w-3xl">
        <h1 className="text-4xl">Talk to us</h1>
        <p className="mt-5 text-lg">
          The fastest way to get anything done here is the phone. A person answers — not a menu, not a robot — {' '}
          {BUSINESS.hours}.
        </p>

        <div className="mt-8 rounded-card border-2 border-amber bg-amber-lt p-8 text-center">
          <p className="font-sans text-lg">Call or text</p>
          <p className="mt-2 text-4xl font-bold text-navy">
            <PhoneLink />
          </p>
          <p className="mt-2 text-slate">{BUSINESS.hours}</p>
          <div className="mt-6 flex justify-center">
            <PhoneButton />
          </div>
        </div>

        <section className="mt-10">
          <h2 className="text-2xl">Prefer email?</h2>
          <p className="mt-2">
            <a href={`mailto:${BUSINESS.email}`} className="font-sans font-bold underline underline-offset-4">
              {BUSINESS.email}
            </a>{' '}
            — we answer the same day.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl">Where we work</h2>
          <p className="mt-2">
            {BUSINESS.legalArea}. Full memberships in the Soo; Cottage Watch on St. Joseph Island. If you’re a little
            outside those lines, call anyway — if you’re near the route we can usually make it work.
          </p>
        </section>

        <section id="message" className="mt-10 rounded-card border border-line bg-white p-7">
          <h2 className="text-2xl">Send us a message</h2>
          <p className="mt-2">
            Leave your name, your number and what you need. We’ll call you back — usually within the hour.
          </p>
          {/* The message form is wired to the shared lead pipeline in prompt 04. */}
          <ContactFormSlot />
        </section>
      </div>
    </div>
  );
}

/** Replaced by the real form in prompt 04; keeps the page complete in the meantime. */
function ContactFormSlot() {
  return (
    <p className="mt-4 text-slate">
      Or just <PhoneLink /> — that always works.
    </p>
  );
}
