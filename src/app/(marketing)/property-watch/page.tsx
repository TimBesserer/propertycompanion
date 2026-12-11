import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { JsonLd } from '@/components/marketing/JsonLd';
import { COPY, SERVICE_STARTS, getTier } from '@/lib/constants';
import { propertyWatchJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Property Watch for empty homes and cottages',
  description:
    'Scheduled checks of empty homes in Sault Ste. Marie and cottages on St. Joseph Island, every week or every two weeks: heat, propane, doors, windows and leaks, with a photo report emailed to you and your family after every visit. Quoted per property, billed monthly.',
  alternates: { canonical: '/property-watch' },
};

const CHECKS = [
  {
    title: 'Outside',
    body: 'A walk all the way around, not just to the front door. Doors, windows, the roofline, the outbuildings, and anything the wind moved or somebody shouldn’t have.',
  },
  {
    title: 'Heat',
    body: 'Furnace or heat source running, and the thermostat photographed at its reading so you can see the temperature the house is actually holding. A frozen pipe is the expensive one.',
  },
  {
    title: 'Propane',
    body: 'The tank level read and photographed every visit, so a delivery never gets missed while you’re away.',
  },
  {
    title: 'Doors and windows',
    body: 'Every door and window checked locked and closed, inside and out. Any sign somebody has been in gets photographed and you hear from us right away.',
  },
  {
    title: 'Leaks',
    body: 'Ceilings, corners, under the sinks, around the water heater, and the sump if there is one. A stain that’s new gets photographed and you hear about it that day, not next month.',
  },
];

export default function PropertyWatchPage() {
  const tier = getTier('cottage_watch');

  return (
    <>
      <JsonLd data={propertyWatchJsonLd()} />
      <div className="py-12">
        <div className="container-pc">
          <header className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl">{tier.name}</h1>
            <p className="mt-5 text-lg">
              You’re away for the winter, or the cottage is shut until summer, and the place is sitting there empty. We
              go and check it every week or every two weeks, inside and out, and then you see exactly what we saw.
            </p>
            <p className="mt-3 text-lg">
              Homes, cottages and camps in Sault Ste. Marie, on St. Joseph Island, and along Highway 17 in between.
            </p>
            <p className="mt-5 font-sans text-2xl font-bold text-navy">
              {COPY.quotedLine}
              <span className="block text-[17px] font-normal text-ink">{SERVICE_STARTS.propertyWatch}</span>
            </p>
            <div className="mt-7">
              <ButtonLink href="/reserve?tier=property_watch" size="lg">
                {tier.ctaLabel}
              </ButtonLink>
            </div>
          </header>

          <section className="mt-14">
            <h2 className="text-3xl">What a check covers</h2>
            <dl className="mt-6 grid gap-5 md:grid-cols-2">
              {CHECKS.map((check) => (
                <div key={check.title} className="rounded-card border border-line bg-white p-6">
                  <dt className="font-sans text-xl font-bold text-navy">{check.title}</dt>
                  <dd className="mt-2">{check.body}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-14 rounded-card bg-amber-lt p-8">
            <h2 className="text-3xl">Every week, or every two weeks</h2>
            <p className="mt-3 max-w-prose">
              You pick. Most insurers expect someone to check an empty house while you’re away, and some say how often.
              Have a look at your policy, or ask your broker, and we’ll set the schedule to match it.
            </p>
            <p className="mt-3 max-w-prose">
              Every visit is dated and photographed. If your insurer ever asks whether the house was being checked, you
              have the whole winter on record.
            </p>
          </section>

          <section className="mt-14">
            <h2 className="text-3xl">If we find a problem</h2>
            <p className="mt-3 max-w-prose">
              We phone you first, from the house. If it can’t wait, like no heat, a leak, or the propane running low, we
              call the heating or propane company you’ve told us to use and let them in. You tell us who those are when we
              set things up, so nobody is scrambling for a number at the worst moment.
            </p>
          </section>

          <section className="mt-14">
            <h2 className="text-3xl">The photo report is the whole product</h2>
            <p className="mt-3 max-w-prose">
              Anyone can promise to drive by. What you’re actually buying is the proof: after every visit, the photos
              and what we checked come to your email, and to anyone in the family you name. You get a short text too,
              so you know it’s there. Nobody has to sign in to anything or download an app.
            </p>
            <p className="mt-3 max-w-prose">
              Our own cottage is on St. Joe’s. We check it the same way we check yours.
            </p>
          </section>

          <section className="mt-14">
            <h2 className="text-3xl">Add-ons</h2>
            <ul className="mt-4 space-y-3">
              <li className="relative max-w-prose pl-8">
                <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber-deep">
                  +
                </span>
                A blown path to the door and the propane tank, and the end of the driveway cleared, so the propane truck
                and the next visit can get in. Quoted per property.
              </li>
              <li className="relative max-w-prose pl-8">
                <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber-deep">
                  +
                </span>
                A lawn cut or two before you come up for the summer.{' '}
                <a href="/lawn-care" className="font-sans font-bold underline underline-offset-4">
                  Lawn care starts in April
                </a>
                .
              </li>
              <li className="relative max-w-prose pl-8">
                <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber-deep">
                  +
                </span>
                Small handyman jobs while we’re there: a hinge, a furnace filter, a smoke alarm battery. We tell you the
                price before we start.
              </li>
            </ul>
          </section>

          <section className="mt-14">
            <h2 className="text-3xl">Paying for it</h2>
            <p className="mt-3 max-w-prose">{COPY.paymentLine}</p>
            <p className="mt-3 max-w-prose">
              <strong>{COPY.referralLine}</strong>
            </p>
          </section>

          <section className="mt-14 rounded-card bg-navy p-8 text-center text-white">
            <h2 className="text-2xl text-white">Rather just talk it through?</h2>
            <p className="mt-3 text-white/95">
              Tell us where the place is and what worries you about it. Five minutes on the phone and we’ll both know if
              this is a fit.
            </p>
            <p className="mt-4 text-2xl">
              <PhoneLink className="text-white" showHours />
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
