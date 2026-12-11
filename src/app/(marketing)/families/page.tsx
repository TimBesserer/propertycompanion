import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { COPY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'For families: we watch Mom and Dad’s house',
  description:
    'Parents wintering down south? We check their empty house in Sault Ste. Marie every week or every two weeks, inside and out, and the photo report comes to your email too. Set it up from anywhere, pay from anywhere.',
  alternates: { canonical: '/families' },
  openGraph: {
    title: 'We watch Mom and Dad’s house — Property Companion',
    description:
      'Their house checked while they’re away for the winter: heat, propane, doors, leaks. The photos come to you too, wherever you live.',
  },
};

const STEPS = [
  {
    title: 'You set it up',
    body: 'One phone call or one form, from wherever you are. You give us the address and how to reach your parents; we look at the place, sort out the keys, and quote the price to you.',
  },
  {
    title: 'We check the house',
    body: 'Every week or every two weeks while they’re away. Same faces every visit, police-checked. Heat, thermostat, propane, doors, windows, and a proper look for leaks.',
  },
  {
    title: 'Everyone gets the photos',
    body: 'After every visit the photo report goes by email to your parents and to you, and to a brother or sister too if they want it. Nobody has to sign in to anything.',
  },
  {
    title: 'You get the bill, if you like',
    body: 'Card or e-Transfer, in your name or theirs, monthly after the work. Whoever isn’t paying never sees an invoice.',
  },
];

export default function FamiliesPage() {
  return (
    <div className="py-12">
      <div className="container-pc">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl">Mom and Dad away for the winter?</h1>
          <p className="mt-5 text-lg">
            They’re in Florida or Arizona until April. The house in the Soo is sitting empty, the furnace is running on
            its own, and you’re in Toronto wondering who would even notice if it stopped. We would. We watch Mom and Dad’s
            house, and you get the photos too.
          </p>
          <p className="mt-5 text-xl font-bold">{COPY.familyLine}</p>
          <div className="mt-8">
            <ButtonLink href="/reserve?tier=parents" size="lg">
              Watch my parents’ house
            </ButtonLink>
          </div>
        </header>

        <section className="mt-14">
          <h2 className="text-3xl">How it works when nobody’s home</h2>
          <ol className="mt-6 grid gap-5 md:grid-cols-2">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-card border border-line bg-white p-6">
                <span
                  aria-hidden="true"
                  className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-navy font-sans text-lg font-bold text-white"
                >
                  {i + 1}
                </span>
                <h3 className="text-xl">{step.title}</h3>
                <p className="mt-2">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14 rounded-card bg-amber-lt p-8">
          <h2 className="text-3xl">The empty-house worry, specifically</h2>
          <div className="mt-4 max-w-prose space-y-4">
            <p>
              A furnace that quits in January. A pipe that lets go behind a wall. A propane tank that ran lower than
              anyone thought. In an empty house nobody notices for weeks, and by then it’s an insurance claim.
            </p>
            <p>
              We go in, we look, and if something is wrong we phone your parents and you, then the heating or propane
              company they’ve chosen. Most insurers expect someone to check on an empty house anyway; this way it’s done
              properly and it’s on record.
            </p>
            <p>And then the photos arrive, and you can stop thinking about it.</p>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl">Who gets the reports</h2>
          <p className="mt-3 max-w-prose">
            Your parents are the client, and they decide who else gets the photo reports. One phone call from them and
            you’re on the list, by email. A brother in Calgary can be added the same way, and anyone can be taken off
            again just as easily.
          </p>
          <p className="mt-3 max-w-prose">
            <strong>The reports never include billing.</strong> Whoever pays sees the invoices; everyone else just sees
            the house.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl">Paying from away</h2>
          <p className="mt-3 max-w-prose">
            Put it in your name and pay by card or e-Transfer. That’s the usual arrangement for families out of town:
            the checks happen at their house, and the bill comes to you.
          </p>
          <p className="mt-3 max-w-prose">{COPY.paymentLine}</p>
        </section>

        <section className="mt-14 rounded-card bg-navy p-8 text-center text-white">
          <h2 className="text-2xl text-white">Talk to us before you set it up</h2>
          <p className="mt-3 text-white/95">
            Call from wherever you are. We’re on Ontario time, 7am to 9pm. Tell us the address and what you’re worried
            about, and we’ll tell you honestly whether we’re the right fit.
          </p>
          <p className="mt-4 text-2xl">
            <PhoneLink className="text-white" showHours />
          </p>
          <div className="mt-6">
            <ButtonLink href="/reserve?tier=parents" size="lg">
              Watch my parents’ house
            </ButtonLink>
          </div>
        </section>
      </div>
    </div>
  );
}
