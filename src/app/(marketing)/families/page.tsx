import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { COPY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'For families away — set it up for your parents',
  description:
    'Live in Toronto while your parents are in the Soo? Set up their lawn, leaves and snow clearing, pay from anywhere, and get the photo on your phone after every visit. It’s the text that replaces the worry.',
  alternates: { canonical: '/families' },
  openGraph: {
    title: 'Set it up for your parents — Property Companion',
    description:
      'Their driveway cleared at 5 cm, ridge included. Billed to you, service to them, and a photo to your phone after every visit.',
  },
};

const STEPS = [
  {
    title: 'You set it up',
    body: 'One phone call or one form. You give us the address and the best way to reach your parents; we do the property look and confirm the price with you.',
  },
  {
    title: 'They get the service',
    body: 'Same two faces every visit, police-checked. Your parents don’t have to arrange anything, remember anything or pay anything — most of ours never touch the website at all.',
  },
  {
    title: 'You get the proof',
    body: 'A photo to your phone after every visit, and a timeline in the portal you can scroll back through. Driveway clear. Walk salted. Everything fine.',
  },
  {
    title: 'You get the bill',
    body: 'Card or e-transfer, in your name, monthly, after the work. Your parents never see an invoice unless you want them to.',
  },
];

export default function FamiliesPage() {
  return (
    <div className="py-12">
      <div className="container-pc">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl">Live away? This one’s for you.</h1>
          <p className="mt-5 text-lg">
            It’s ten at night in Toronto, it’s been snowing in the Soo since noon, and you’re wondering whether your
            mother is going to try the driveway herself in the morning. That’s the part we actually fix.
          </p>
          <p className="mt-5 text-xl font-bold">{COPY.familyLine}</p>
          <div className="mt-8">
            <ButtonLink href="/reserve?tier=parents" size="lg">
              Set it up for my parents
            </ButtonLink>
          </div>
        </header>

        <section className="mt-14">
          <h2 className="text-3xl">How it works when you’re not here</h2>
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
          <h2 className="text-3xl">The winter worry, specifically</h2>
          <div className="mt-4 max-w-prose space-y-4">
            <p>
              The city plow goes by at 6am and leaves a ridge across the end of the driveway that a 78-year-old should
              not be shovelling. Around here, most companies charge extra for that ridge or put it in a premium tier.
              Ours is included in every membership, every storm.
            </p>
            <p>
              We come automatically at 5 cm. Nobody has to notice the snow, decide it’s bad enough, find the number and
              make the call — which is the part that actually fails when someone is 80 and doesn’t want to be a bother.
            </p>
            <p>
              And then the photo arrives, and you can stop thinking about it.
            </p>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl">Sharing it with the rest of the family</h2>
          <p className="mt-3 max-w-prose">
            Your parent is the member, and they decide who else sees the reports. From their portal — or with one phone
            call to us — they can add you by email. You get your own sign-in, and you see the visits and the photos for
            their property.
          </p>
          <p className="mt-3 max-w-prose">
            <strong>You never see their billing, and they never see yours.</strong> If a brother in Calgary wants in too,
            they can be added the same way. Any of it can be turned off again in one click.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl">Paying from away</h2>
          <p className="mt-3 max-w-prose">
            Put the membership in your name and pay by card — it’s the usual arrangement for families out of town. The
            work happens at their house, the bill comes to you, monthly, after the work is done.
          </p>
          <p className="mt-3 max-w-prose">
            <strong>{COPY.monthlyLine}</strong> There’s no season to prepay and no contract to sign, which matters
            around here: a local competitor took a winter’s worth of prepayments and folded in January. You can stop us
            at the end of any month.
          </p>
        </section>

        <section className="mt-14 rounded-card bg-navy p-8 text-center text-white">
          <h2 className="text-2xl text-white">Talk to us before you set it up</h2>
          <p className="mt-3 text-white/95">
            Call from wherever you are — we’re on Ontario time, 7am to 9pm. Tell us the address and what you’re worried
            about, and we’ll tell you honestly whether we’re the right fit.
          </p>
          <p className="mt-4 text-2xl">
            <PhoneLink className="text-white" showHours />
          </p>
          <div className="mt-6">
            <ButtonLink href="/reserve?tier=parents" size="lg">
              Set it up for my parents
            </ButtonLink>
          </div>
        </section>
      </div>
    </div>
  );
}
