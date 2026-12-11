import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { JsonLd } from '@/components/marketing/JsonLd';
import { COPY, LAWN, NEVER_OFFERED, SERVICE_STARTS } from '@/lib/constants';
import { lawnCareJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Lawn care from April 2027',
  description:
    'Spring cleanup and lawn cuts in Sault Ste. Marie and on St. Joseph Island, from April 2027. Priced per cut and quoted per property after a look, with a pre-arrival cut for cottages before the owners come up. Reserve now, nothing charged today.',
  alternates: { canonical: '/lawn-care' },
};

export default function LawnCarePage() {
  const pesticide = NEVER_OFFERED[0];

  return (
    <div className="py-12">
      <JsonLd data={lawnCareJsonLd()} />
      <div className="container-pc">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl">{LAWN.name}</h1>
          <p className="mt-5 text-lg">{LAWN.summary}</p>
          <p className="mt-5 font-sans text-2xl font-bold text-navy">
            {LAWN.priceNote}
            <span className="block text-[17px] font-normal text-ink">{SERVICE_STARTS.lawnCare}</span>
          </p>
          <div className="mt-7">
            <ButtonLink href="/reserve?tier=lawn_care" size="lg">
              {LAWN.ctaLabel}
            </ButtonLink>
          </div>
        </header>

        <section className="mt-14 rounded-card border-4 border-amber bg-amber-lt p-8">
          <h2 className="text-3xl">{LAWN.preArrival.title}</h2>
          <p className="mt-3 max-w-prose text-lg">{LAWN.preArrival.body}</p>
        </section>

        <div className="mt-14 grid gap-5 md:grid-cols-2">
          <section className="rounded-card border border-line bg-white p-7">
            <h2 className="text-2xl">{LAWN.cleanup.title}</h2>
            <p className="mt-3">{LAWN.cleanup.body}</p>
          </section>
          <section className="rounded-card border border-line bg-white p-7">
            <h2 className="text-2xl">{LAWN.cuts.title}</h2>
            <p className="mt-3">{LAWN.cuts.body}</p>
          </section>
        </div>

        <section className="mt-14">
          <h2 className="text-3xl">{LAWN.quote.title}</h2>
          <p className="mt-3 max-w-prose">{LAWN.quote.body}</p>
          <p className="mt-3 max-w-prose">
            Cuts are billed monthly, after the work, for the cuts we actually did. Nothing is charged when you reserve.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl">What’s included</h2>
          <ul className="mt-4 space-y-3">
            {LAWN.includes.map((line) => (
              <li key={line} className="relative max-w-prose pl-8">
                <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber-deep">
                  ✓
                </span>
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-prose">
            <strong>What we don’t do:</strong> {pesticide.what.toLowerCase()}. {pesticide.why}
          </p>
        </section>

        <section className="mt-14 rounded-card bg-navy p-8 text-white">
          <h2 className="text-2xl text-white">Reserve now for April</h2>
          <p className="mt-3 max-w-prose text-white/95">
            {COPY.serviceStartLine} We plan the spring route from the reservations we have, so the earlier you tell us,
            the easier it is to fit you in.
          </p>
          <p className="mt-3 max-w-prose text-white/95">
            <strong>{COPY.referralLine}</strong>
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ButtonLink href="/reserve?tier=lawn_care" size="lg">
              {LAWN.ctaLabel}
            </ButtonLink>
            <span className="font-sans text-white">
              or call <PhoneLink className="text-white" />
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
