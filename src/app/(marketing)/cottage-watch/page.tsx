import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { tierPriceLabel } from '@/components/marketing/TierCards';
import { JsonLd } from '@/components/marketing/JsonLd';
import { getTier } from '@/lib/constants';
import { cottageWatchJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Cottage Watch on St. Joseph Island',
  description:
    'Scheduled checks on your St. Joseph Island cottage: doors, windows, heat, hydro, sump and a proper leak scan, spring opening and fall closing, after-storm visits — and a photo report to your phone every single visit. Starting April 2027, billed monthly.',
  alternates: { canonical: '/cottage-watch' },
};

const CHECKS = [
  {
    title: 'Security',
    body: 'Doors and windows, locks, the outbuildings, and any sign somebody has been where they shouldn’t. We walk the whole place, not just the front door.',
  },
  {
    title: 'Heat',
    body: 'Thermostat photographed at the reading, furnace or heat source running, and the temperature it’s actually holding. A frozen line is the expensive one.',
  },
  {
    title: 'Sump and water',
    body: 'Sump pump tested, pit checked, water off and drained where it should be. We know what a cottage looks like when a line lets go, and we’d rather it never happened to yours.',
  },
  {
    title: 'Leak scan',
    body: 'Ceilings, corners, under sinks, around the tank. A stain that’s new gets photographed and you hear from us that day, not next month.',
  },
  {
    title: 'After the storm',
    body: 'Roofline, shingles, trees and branches over the building, and a look at what the storm left in the driveway. Extra visit after a serious blow, no charge.',
  },
];

export default function CottageWatchPage() {
  const tier = getTier('cottage_watch');

  return (
    <>
      <JsonLd data={cottageWatchJsonLd()} />
    <div className="py-12">
      <div className="container-pc">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl">Cottage Watch on St. Joe’s</h1>
          <p className="mt-5 text-lg">
            You’re in Toronto, or Sudbury, or just across the bridge for the winter. The camp is sitting there in the
            dark. We go and look, and then you see exactly what we saw.
          </p>
          <p className="mt-5 font-sans text-2xl font-bold text-navy">
            {tierPriceLabel(tier)}
            <span className="block text-[16px] font-normal text-slate">{tier.priceNote}</span>
          </p>
          <div className="mt-7">
            <ButtonLink href="/reserve?tier=cottage_watch" size="lg">
              Watch my cottage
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
          <h2 className="text-3xl">Spring opening, fall closing</h2>
          <p className="mt-3 max-w-prose">
            In the fall: water off and lines drained, tank handled, furniture and cushions in, everything perishable
            out, storm doors on, and the place buttoned up properly. You get the photo set when it’s finished so you can
            see it’s done right — and so you know where you left things.
          </p>
          <p className="mt-3 max-w-prose">
            In the spring we reverse it: water back on and lines checked, storm doors off, the winter’s branches picked
            up, and the place ready before your first long weekend — with the photos to prove it.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl">The photo report is the whole product</h2>
          <p className="mt-3 max-w-prose">
            Anyone can promise to drive by. What you’re actually buying is the evidence: a set of photos to your phone
            after every single visit, kept in your portal so you can scroll back through the winter and see the place was
            fine in December, and fine in January, and fine in February.
          </p>
          <p className="mt-3 max-w-prose">
            Our own cottage is on St. Joe’s. We check it the same way we check yours.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl">Add-ons for cottage members</h2>
          <ul className="mt-4 space-y-3">
            <li className="relative max-w-prose pl-8">
              <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
                +
              </span>
              Grass through the summer, so the place doesn’t look empty.
            </li>
            <li className="relative max-w-prose pl-8">
              <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
                +
              </span>
              Winter driveway clearing, timed to your visits: tell us when you’re coming up, and the driveway is clear
              when you get there. Quoted per property.
            </li>
            <li className="relative max-w-prose pl-8">
              <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
                +
              </span>
              Handyman jobs while we’re there — a hinge, a filter, a smoke alarm battery.
            </li>
            <li className="relative max-w-prose pl-8">
              <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
                +
              </span>
              Junk and downsizing runs when you’re clearing the place out.
            </li>
          </ul>
          <p className="mt-6 max-w-prose">
            A plain word about winter driveways: in town we clear automatically at 5 cm; on the island we clear{' '}
            <strong>for your arrival</strong>. St. Joe’s is a 45-minute drive, and we’d rather make you a promise we can
            keep every single time than one that fails in the worst storm of the year. Coming up Friday? It’s clear
            Thursday. Need it opened for an oil delivery or an emergency? Call us. That’s the deal, and it’s an honest
            one.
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
