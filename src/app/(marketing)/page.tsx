import type { Metadata } from 'next';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/Button';
import { FaqList } from '@/components/marketing/FaqList';
import { JsonLd } from '@/components/marketing/JsonLd';
import { HOME_FAQS } from '@/lib/faq';
import { localBusinessJsonLd } from '@/lib/seo';
import { BUSINESS, COPY, LAWN, SERVICE_STARTS, TRUST_PILLARS, getTier } from '@/lib/constants';

export const metadata: Metadata = {
  title: `${BUSINESS.name} · ${BUSINESS.tagline} · Sault Ste. Marie & St. Joseph Island`,
  description:
    'Property Watch for empty homes and cottages in Sault Ste. Marie and on St. Joseph Island: a check every week or every two weeks, inside and out, with the photos emailed to you and your family. Lawn care from April 2027, priced per cut. Quoted per property, billed monthly.',
  alternates: { canonical: '/' },
  openGraph: {
    title: `${BUSINESS.name} · ${BUSINESS.tagline}`,
    description:
      'Away this winter? We check on the house every week or every two weeks and email you the photos. Lawn care from April 2027. Sault Ste. Marie and St. Joseph Island.',
    type: 'website',
    locale: 'en_CA',
  },
};

const STEPS = [
  {
    n: 1,
    title: 'One call to set it up',
    body: 'Call, text, or use the form. We take a look at the place, agree how often to come, and sort out the keys. We quote your price before you agree to anything, and nothing is charged today.',
  },
  {
    n: 2,
    title: 'We just come',
    body: 'Every week or every two weeks, on the schedule you picked. We walk around the outside, then go in: heat running, thermostat reading, propane level, doors, windows, and a proper look for leaks.',
  },
  {
    n: 3,
    title: 'The photos come to you',
    body: 'After every visit the photo report lands in your email, and in your son’s or daughter’s too if you like, wherever they live. No sign-in, no app. If something’s wrong, we phone you first.',
  },
];

export default function HomePage() {
  const watch = getTier('cottage_watch');

  return (
    <>
      <JsonLd data={localBusinessJsonLd()} />

      {/* Hero: Property Watch */}
      <section className="bg-gradient-to-b from-navy to-navy-dark py-14 text-center text-white sm:py-16">
        <div className="container-pc">
          <p className="font-sans text-[17px] font-bold uppercase tracking-wide text-white/90">{watch.name}</p>
          <h1 className="mx-auto mt-3 max-w-4xl text-4xl text-white">{COPY.heroHeadline}</h1>
          <p className="mx-auto mt-5 max-w-3xl text-xl text-white/95">{COPY.heroSub}</p>
          <p className="mt-4 font-sans text-[17px] text-white/90">
            {SERVICE_STARTS.propertyWatch} · {COPY.quotedLine} · {COPY.photoPromise}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href="/reserve?tier=property_watch" size="lg">
              {watch.ctaLabel}
            </ButtonLink>
            <ButtonLink
              href="/property-watch"
              size="lg"
              variant="ghost"
              className="border-white/70 text-white hover:bg-white hover:text-navy"
            >
              What we check
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Second band: Lawn Care */}
      <section className="border-t-4 border-amber bg-amber-lt py-12">
        <div className="container-pc mx-auto max-w-4xl text-center">
          <h2 className="text-3xl">
            {LAWN.name}, from April. Reserve now.
          </h2>
          <p className="mx-auto mt-4 max-w-3xl text-lg">
            {LAWN.summary} For cottages, the one people like best is the <strong>pre-arrival cut</strong>: a cut or two
            before you come up for the summer, so the place looks lived in when you pull in.
          </p>
          <p className="mt-3 font-sans text-[17px] font-bold text-navy">
            {SERVICE_STARTS.lawnCare} · {LAWN.priceNote}
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href="/reserve?tier=lawn_care" size="lg">
              {LAWN.ctaLabel}
            </ButtonLink>
            <ButtonLink href="/lawn-care" size="lg" variant="ghost">
              How lawn care works
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-14">
        <div className="container-pc">
          <h2 className="text-center text-3xl">How Property Watch works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.n} className="rounded-card border border-line bg-white p-6">
                <span
                  aria-hidden="true"
                  className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-navy font-sans text-xl font-bold text-white"
                >
                  {step.n}
                </span>
                <h3 className="text-xl">{step.title}</h3>
                <p className="mt-2">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="mx-auto mt-8 max-w-3xl text-center">
            Most insurers expect someone to check an empty house while you’re away. Every visit is dated and
            photographed, so you have the record if you ever need it.{' '}
            <Link href="/property-watch" className="font-sans font-bold underline underline-offset-4">
              Everything a check covers
            </Link>
          </p>
        </div>
      </section>

      {/* Paying */}
      <section className="bg-[#f2f5f7] py-14">
        <div className="container-pc mx-auto max-w-3xl text-center">
          <h2 className="text-3xl">Paying for it</h2>
          <p className="mt-4 text-lg">
            Both services are {COPY.quotedLine.toLowerCase()}, after we’ve had a look. {COPY.paymentLine}
          </p>
          <p className="mt-4 text-lg">
            <strong>{COPY.referralLine}</strong>
          </p>
        </div>
      </section>

      {/* Trust band */}
      <section className="bg-navy py-14 text-white">
        <div className="container-pc">
          <h2 className="text-center text-3xl text-white">Why families trust us with the house</h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_PILLARS.map((pillar) => (
              <li key={pillar.title} className="rounded-card border border-white/20 bg-white/10 p-5">
                <h3 className="font-sans text-lg text-white">{pillar.title}</h3>
                <p className="mt-2 text-[17px] text-white/95">{pillar.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Family */}
      <section className="bg-amber-lt py-14">
        <div className="container-pc mx-auto max-w-3xl text-center">
          <h2 className="text-3xl">Mom and Dad down south for the winter?</h2>
          <p className="mt-5 text-lg">
            Their house in the Soo is sitting empty until April, and you’re in Toronto or Ottawa or out west. We check
            it for them, and the photos come to <strong>your</strong> email too: heat on, doors locked, everything fine.
          </p>
          <p className="mt-4 text-lg">
            <strong>{COPY.familyLine}</strong>
          </p>
          <div className="mt-7">
            <ButtonLink href="/families" size="lg">
              Watching a parent’s house
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-14">
        <div className="container-pc">
          <h2 className="mb-8 text-center text-3xl">Questions people ask</h2>
          <FaqList items={HOME_FAQS} />
          <p className="mt-6 text-center">
            <a href="/faq" className="font-sans font-bold underline underline-offset-4">
              More questions and answers
            </a>
          </p>
        </div>
      </section>
    </>
  );
}
