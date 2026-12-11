/**
 * Structured-data builders (schema.org JSON-LD) for the marketing pages.
 * Everything reads from lib/constants and lib/faq — change a fact once,
 * search engines and LLM crawlers see the same thing the humans do.
 *
 * Since 2026-12-11 neither service publishes a price: both are quoted per
 * property, so the offers carry no price fields.
 */

import { BUSINESS, LAUNCH, LAWN, getTier } from '@/lib/constants';
import type { Faq } from '@/lib/faq';

/** ISO date lawn care begins — the April 2027 cleanup round. */
const LAWN_STARTS = '2027-04-01';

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
  // The Highway 17 East corridor between the Soo and the island turnoff (2026-12-11).
  ...['Echo Bay', 'Laird', 'Desbarats'].map((name) => ({
    '@type': 'Place',
    name,
    address: { '@type': 'PostalAddress', addressRegion: 'ON', addressCountry: 'CA' },
  })),
];

const PROVIDER = {
  '@type': 'HomeAndConstructionBusiness',
  name: BUSINESS.name,
  telephone: BUSINESS.phone,
  email: BUSINESS.email,
  url: SITE_URL,
};

const WATCH = getTier('cottage_watch');

const WATCH_DESCRIPTION =
  'Scheduled checks of empty homes and cottages in Sault Ste. Marie, on St. Joseph Island and along Highway 17 East in between, every week or every two weeks: heat and thermostat, propane level, doors and windows, and a leak check, with a photo report emailed to the owner and their family after every visit. Quoted per property, billed monthly.';

const LAWN_DESCRIPTION = `Spring cleanup and lawn cuts from ${LAUNCH.serviceStartLabel}, priced per cut and quoted per property, including a pre-arrival cut for cottages before the owners come up for the summer.`;

function watchOffer() {
  return {
    '@type': 'Offer',
    name: WATCH.name,
    description: WATCH.tagline,
    itemOffered: { '@type': 'Service', name: WATCH.name, description: WATCH_DESCRIPTION },
  };
}

function lawnOffer() {
  return {
    '@type': 'Offer',
    name: LAWN.name,
    description: LAWN.tagline,
    availabilityStarts: LAWN_STARTS,
    itemOffered: { '@type': 'Service', name: LAWN.name, description: LAWN_DESCRIPTION },
  };
}

/** LocalBusiness — the homepage. This is a local-search business first. */
export function localBusinessJsonLd() {
  return {
    '@context': 'https://schema.org',
    ...PROVIDER,
    alternateName: BUSINESS.tagline,
    description: `Property Watch for empty homes and cottages, with a photo report after every visit, and lawn care from ${LAUNCH.serviceStartLabel}. Sault Ste. Marie, St. Joseph Island and Highway 17 East in between.`,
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
    makesOffer: [watchOffer(), lawnOffer()],
  };
}

/** Service — /property-watch. */
export function propertyWatchJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: WATCH.name,
    serviceType: 'Property checks for empty homes and cottages',
    description: WATCH_DESCRIPTION,
    url: `${SITE_URL}/property-watch`,
    provider: PROVIDER,
    areaServed: AREA_SERVED,
    offers: watchOffer(),
  };
}

/** Service — /lawn-care. */
export function lawnCareJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: LAWN.name,
    serviceType: 'Spring cleanup and lawn mowing',
    description: LAWN_DESCRIPTION,
    url: `${SITE_URL}/lawn-care`,
    provider: PROVIDER,
    areaServed: AREA_SERVED,
    offers: lawnOffer(),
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
