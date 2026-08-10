/**
 * Structured-data builders (schema.org JSON-LD) for the marketing pages.
 * Everything reads from lib/constants and lib/faq — change a fact once,
 * search engines and LLM crawlers see the same thing the humans do.
 */

import { BUSINESS, LAUNCH, TIERS, type Tier } from '@/lib/constants';

/** ISO date the memberships actually begin — the April 2027 cleanup round. */
const AVAILABILITY_STARTS = '2027-04-01';
import type { Faq } from '@/lib/faq';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

const AREA_SERVED = [
  {
    '@type': 'City',
    name: 'Sault Ste. Marie',
    address: { '@type': 'PostalAddress', addressRegion: 'ON', addressCountry: 'CA' },
  },
  {
    '@type': 'AdministrativeArea',
    name: 'St. Joseph Township',
    address: { '@type': 'PostalAddress', addressRegion: 'ON', addressCountry: 'CA' },
  },
];

const PROVIDER = {
  '@type': 'HomeAndConstructionBusiness',
  name: BUSINESS.name,
  telephone: BUSINESS.phone,
  email: BUSINESS.email,
  url: SITE_URL,
};

function tierOffer(tier: Tier) {
  return {
    '@type': 'Offer',
    name: `${tier.name} membership`,
    description: tier.tagline,
    priceCurrency: 'CAD',
    price: (tier.monthlyCents / 100).toFixed(2),
    availabilityStarts: AVAILABILITY_STARTS,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: (tier.monthlyCents / 100).toFixed(2),
      priceCurrency: 'CAD',
      unitCode: 'MON',
      valueAddedTaxIncluded: false,
    },
  };
}

/** LocalBusiness — the homepage. This is a local-search business first. */
export function localBusinessJsonLd() {
  return {
    '@context': 'https://schema.org',
    ...PROVIDER,
    alternateName: BUSINESS.tagline,
    description: `Year-round home care membership: lawn, leaves, eavestroughs and snow clearing at ${LAUNCH.snowTriggerCm} cm with the plow ridge included, plus a photo report after every visit. Memberships open now; service starts ${LAUNCH.serviceStartLabel}.`,
    priceRange: '$$',
    currenciesAccepted: 'CAD',
    paymentAccepted: 'Credit Card, E-transfer',
    areaServed: AREA_SERVED,
    address: { '@type': 'PostalAddress', addressLocality: 'Sault Ste. Marie', addressRegion: 'ON', addressCountry: 'CA' },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '07:00',
        closes: '21:00',
      },
    ],
    makesOffer: TIERS.map(tierOffer),
  };
}

/** Service + offer catalog — /memberships. */
export function membershipsJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Home care membership',
    serviceType: 'Lawn care, leaf cleanup, eavestrough cleaning and snow removal',
    description:
      'One membership, all year round: lawn cut and fed, leaves cleaned up, eavestroughs cleared, snow removed automatically at 5 cm with the plow ridge included, and a photo report after every visit. Billed monthly, never a season ahead.',
    url: `${SITE_URL}/memberships`,
    provider: PROVIDER,
    areaServed: AREA_SERVED,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Memberships',
      itemListElement: TIERS.map(tierOffer),
    },
  };
}

/** Service — /cottage-watch. Quoted as a range, so the offer carries min/max. */
export function cottageWatchJsonLd() {
  const tier = TIERS.find((t) => t.id === 'cottage_watch');
  if (!tier) throw new Error('cottage_watch tier missing');
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Cottage Watch',
    serviceType: 'Property checks and cottage watch',
    description:
      'Scheduled checks on St. Joseph Island cottages: doors, windows, heat, hydro, sump and leak scan, spring opening and fall closing, after-storm visits, and a photo report after every single visit. Billed monthly.',
    url: `${SITE_URL}/cottage-watch`,
    provider: PROVIDER,
    areaServed: AREA_SERVED[1],
    offers: {
      '@type': 'Offer',
      name: 'Cottage Watch membership',
      priceCurrency: 'CAD',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        minPrice: (tier.monthlyCents / 100).toFixed(2),
        maxPrice: (tier.monthlyMaxCents / 100).toFixed(2),
        priceCurrency: 'CAD',
        unitCode: 'MON',
        valueAddedTaxIncluded: false,
      },
    },
  };
}

/** FAQPage — /faq only, so the markup lives on exactly one URL. */
export function faqPageJsonLd(faqs: readonly Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  };
}
