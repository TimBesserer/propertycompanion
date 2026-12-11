import type { Metadata } from 'next';
import { PhoneButton, PhoneLink } from '@/components/ui/PhoneLink';
import { ContactForm } from '@/components/marketing/ContactForm';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Contact us',
  description:
    'Call or text Property Companion, 7am to 9pm, seven days a week. Serving Sault Ste. Marie, St. Joseph Island and Highway 17 East in between, Ontario.',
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
            {BUSINESS.legalArea}. Homes and cottages in the Soo, on St. Joseph Island, and along Highway 17 in between (Echo Bay, Laird, Desbarats), for Property Watch and lawn care. If you’re a little
            outside those lines, call anyway — if you’re near the route we can usually make it work.
          </p>
        </section>

        <section id="message" className="mt-10 rounded-card border border-line bg-white p-7">
          <h2 className="text-2xl">Send us a message</h2>
          <p className="mt-2">
            Leave your name, your number and what you need. We’ll call you back — usually within the hour.
          </p>
          <ContactForm />
          <p className="mt-5 text-slate">
            Or just <PhoneLink /> — that always works.
          </p>
        </section>
      </div>
    </div>
  );
}
