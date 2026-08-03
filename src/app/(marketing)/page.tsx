import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { TierCards } from '@/components/marketing/TierCards';
import { FaqList } from '@/components/marketing/FaqList';
import { HOME_FAQS } from '@/lib/faq';
import { BUSINESS, COPY, PILOT, TIERS, TRUST_PILLARS } from '@/lib/constants';
import { formatCentsShort } from '@/lib/money';
import { ADD_ONS } from '@/lib/constants';

export const metadata: Metadata = {
  title: `${BUSINESS.name} · ${BUSINESS.tagline} · Sault Ste. Marie & St. Joseph Island`,
  description:
    'Lawn cut and fed, leaves cleaned up, eavestroughs cleared, snow removed at 5 cm with the ridge included, and a photo when it’s done. One home care membership, fall to spring, for Sault Ste. Marie and St. Joseph Island. Billed monthly, never a season ahead.',
  alternates: { canonical: '/' },
  openGraph: {
    title: `${BUSINESS.name} · ${BUSINESS.tagline}`,
    description:
      'One home care membership, fall to spring. Snow at 5 cm with the ridge included, and a photo to your phone after every visit. Billed monthly, never a season ahead.',
    type: 'website',
    locale: 'en_CA',
  },
};

const STEPS = [
  {
    n: 1,
    title: 'Join in one call',
    body: 'Call, text, or use the form. We confirm your price from a quick look at your property, and you’re on the route. No contract to sign, no season to prepay.',
  },
  {
    n: 2,
    title: 'We just come',
    body: 'Fall visits run on a published schedule: cuts, fertilizer, cleanup, eavestroughs. In winter we come automatically at 5 cm, driveway and plow ridge, every storm. You never phone around for anything again.',
  },
  {
    n: 3,
    title: 'Photo when it’s done',
    body: 'Every visit ends with a photo to your phone, and if you like, to your son or daughter’s phone too, wherever they live. Everyone sleeps better.',
  },
];

/** LocalBusiness structured data — this is a local-search business first. */
function localBusinessJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: BUSINESS.name,
    alternateName: BUSINESS.tagline,
    description:
      'Year-round home care membership: lawn, leaves, eavestroughs and snow clearing at 5 cm with the plow ridge included, plus a photo report after every visit.',
    url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
    telephone: BUSINESS.phone,
    email: BUSINESS.email,
    priceRange: '$$',
    currenciesAccepted: 'CAD',
    paymentAccepted: 'Credit Card, E-transfer',
    areaServed: [
      { '@type': 'City', name: 'Sault Ste. Marie', address: { '@type': 'PostalAddress', addressRegion: 'ON', addressCountry: 'CA' } },
      { '@type': 'AdministrativeArea', name: 'St. Joseph Township', address: { '@type': 'PostalAddress', addressRegion: 'ON', addressCountry: 'CA' } },
    ],
    address: { '@type': 'PostalAddress', addressLocality: 'Sault Ste. Marie', addressRegion: 'ON', addressCountry: 'CA' },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '07:00',
        closes: '21:00',
      },
    ],
    makesOffer: TIERS.map((tier) => ({
      '@type': 'Offer',
      name: `${tier.name} membership`,
      description: tier.tagline,
      priceCurrency: 'CAD',
      price: (tier.monthlyCents / 100).toFixed(2),
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: (tier.monthlyCents / 100).toFixed(2),
        priceCurrency: 'CAD',
        unitCode: 'MON',
        valueAddedTaxIncluded: false,
      },
    })),
  };
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        // Static, author-controlled object — no user input reaches this.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd()) }}
      />

      {/* Hero */}
      <section className="bg-gradient-to-b from-navy to-navy-dark py-14 text-center text-white sm:py-16">
        <div className="container-pc">
          <h1 className="mx-auto max-w-4xl text-4xl text-white">{COPY.heroHeadline}</h1>
          <p className="mx-auto mt-5 max-w-3xl text-xl text-white/95">
            Grass cut and fed in September. Leaves gone in the fall. Eavestroughs cleaned after they drop. Snow cleared
            automatically at {PILOT.snowTriggerCm} cm all winter, ridge included. A photo to your phone after every
            visit.
          </p>
          <p className="mt-4 font-sans text-[17px] text-white/80">
            Serving Sault Ste. Marie · Cottage checks on St. Joseph Island
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href="/reserve" size="lg">
              Reserve your founding spot
            </ButtonLink>
            <ButtonLink
              href="/memberships"
              size="lg"
              variant="ghost"
              className="border-white/70 text-white hover:bg-white hover:text-navy"
            >
              See prices
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Founding banner */}
      <aside className="border-t-4 border-amber bg-amber-lt py-5 text-center">
        <div className="container-pc">
          <p className="mx-auto max-w-4xl">
            <strong className="font-sans text-navy">
              Founding season, {PILOT.memberCap} memberships only. Service starts this September.
            </strong>{' '}
            Join now and keep your founding rate for the entire first year of the full service. Billed monthly. Cancel
            anytime. Nobody ever pays a season ahead.
          </p>
        </div>
      </aside>

      {/* How it works */}
      <section className="py-14">
        <div className="container-pc">
          <h2 className="text-center text-3xl">How it works</h2>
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
        </div>
      </section>

      {/* Memberships */}
      <section className="bg-[#f2f5f7] py-14">
        <div className="container-pc">
          <h2 className="text-center text-3xl">Pick your membership · September to March</h2>
          <div className="mt-8">
            <TierCards />
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-center font-sans text-[17px] text-slate">
            {COPY.sizeBandFootnote}
          </p>
          <p className="mx-auto mt-4 max-w-3xl text-center font-sans text-[17px] text-slate">
            Member add-ons: handyman small jobs ({formatCentsShort(ADD_ONS.handyman.hourlyCents)}/hr + HST, one-hour
            minimum, grab bars to furnace filters) · junk &amp; downsizing runs (from{' '}
            {formatCentsShort(ADD_ONS.junk.loads[0].cents)} + HST a load, disposal included) · Christmas lights ·
            eavestrough guards. Fertilizer and seed only; no pesticide spraying.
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
          <h2 className="text-3xl">Live away? This one’s for you.</h2>
          <p className="mt-5 text-lg">
            If Mom and Dad are in the Soo and you’re in Toronto or Ottawa or out west, you know the winter worry. Join
            for them, and the photo comes to <strong>your</strong> phone after every storm: driveway clear, walk salted,
            everything fine.
          </p>
          <p className="mt-4 text-lg">
            <strong>{COPY.familyLine}</strong>
          </p>
          <div className="mt-7">
            <ButtonLink href="/reserve?tier=parents" size="lg">
              Set it up for my parents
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
