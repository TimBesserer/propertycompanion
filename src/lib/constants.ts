/**
 * Single source of truth for business facts, pricing and copy fragments.
 * Marketing pages, the portal, Stripe setup and seed data all read from here —
 * change a price once, it changes everywhere.
 */

export const BUSINESS = {
  name: 'Property Companion',
  tagline: 'The Mow & Snow Company',
  legalArea: 'Sault Ste. Marie & St. Joseph Island, Ontario',
  serviceAreas: ['Sault Ste. Marie', 'St. Joseph Island'],
  /** TODO(launch): replace with the real number before go-live — prompt 10 greps for 555-0123. */
  phone: '705-555-0123',
  phoneHref: 'tel:+17055550123',
  hours: '7am–9pm, seven days',
  email: 'hello@propertycompanion.ca',
  etransferEmail: 'hello@propertycompanion.ca',
} as const;

/** Pilot season window. */
export const PILOT = {
  seasonLabel: 'September 2026 – March 2027',
  memberCap: 25,
  memberGate: 18,
  snowTriggerCm: 5,
} as const;

export type TierId = 'seasons' | 'seasons_plus' | 'cottage_watch';

export type Tier = {
  id: TierId;
  name: string;
  /** Monthly price in integer cents, pre-tax. Cottage Watch is a range — this is the entry point. */
  monthlyCents: number;
  /** Upper bound for ranged tiers; equal to monthlyCents for fixed tiers. */
  monthlyMaxCents: number;
  /** The small line under the tier name on the card. */
  tagline: string;
  /** The small note beside the price. */
  priceNote: string;
  ctaLabel: string;
  /** Verbatim from the original site — this copy is tested. */
  features: string[];
  /** Longer inclusion list for /memberships. */
  detail: string[];
  highlight?: boolean;
  badge?: string;
  propertyType: 'home' | 'cottage';
};

export const TIERS: readonly Tier[] = [
  {
    id: 'seasons',
    name: 'Seasons',
    monthlyCents: 14500,
    monthlyMaxCents: 14500,
    propertyType: 'home',
    tagline: 'The essentials, fall to spring',
    priceNote: 'September to March',
    ctaLabel: 'Reserve my spot',
    features: [
      'Lawn cut every two weeks, September to mid-October',
      'Full fall leaf cleanup before the snow flies',
      'Snow cleared automatically at 5 cm, every storm, all winter',
      'The ridge the city plow leaves: included, every time',
      'Front walk, steps and door paths shovelled and salted, every visit: included',
    ],
    detail: [
      'Biweekly mowing from the first week of September to mid-October, trimmed and blown clean.',
      'One full leaf cleanup: lawn, beds and window wells, hauled away, before the snow flies.',
      'Automatic snow clearing at 5 cm — you never phone us, we’re already coming.',
      'The plow ridge at the end of the driveway, cleared every single time.',
      'Front walk, steps and the path to the door shovelled and salted on every winter visit.',
      'A text when we’re dispatched, and a photo to your phone when the visit is done.',
    ],
  },
  {
    id: 'seasons_plus',
    name: 'Seasons+',
    monthlyCents: 19900,
    monthlyMaxCents: 19900,
    propertyType: 'home',
    highlight: true,
    badge: 'Most popular',
    tagline: 'Most popular · the whole property',
    priceNote: 'September to March',
    ctaLabel: 'Reserve my spot',
    features: [
      'Everything in Seasons, plus:',
      'Fall fertilizer and overseeding, so the lawn comes back thicker in spring',
      'Eavestroughs cleaned after the leaves drop, photos before and after',
      'Before-and-after photos of every eavestrough clean, sent to you or the family group chat',
    ],
    detail: [
      'Everything in the Seasons membership.',
      'Fall fertilizer and overseeding in September, so the lawn comes back thicker in the spring.',
      'Eavestroughs cleaned out after the leaves have finished dropping — the job nobody your age should be on a ladder for.',
      'Before-and-after photos of the eavestrough clean, so you can see what came out.',
      'Priority on the storm route.',
    ],
  },
  {
    id: 'cottage_watch',
    name: 'Cottage Watch',
    monthlyCents: 9500,
    monthlyMaxCents: 13500,
    propertyType: 'cottage',
    tagline: 'For your camp on St. Joe’s',
    priceNote: '1 or 2 visits per month',
    ctaLabel: 'Watch my cottage',
    features: [
      'Walk-around and interior check: doors, windows, heat, hydro, sump',
      'Fall closing, leak and ice-dam scan, after-storm visits',
      'Photo report to your phone after every single visit',
      'Grass and winter driveway available as add-ons',
    ],
    detail: [
      'One or two scheduled visits a month, depending on the plan you pick.',
      'Outside: doors, windows, roofline, trees, and anything the last storm moved.',
      'Inside: heat holding, hydro on, sump working, and a proper look for leaks.',
      'Fall closing — water off and drained, and the place buttoned up for winter.',
      'An extra visit after a serious storm, at no charge.',
      'A photo report to your phone after every single visit. This is the whole product.',
      'Grass in the summer and winter driveway clearing available as add-ons.',
    ],
  },
] as const;

export function getTier(id: TierId): Tier {
  const tier = TIERS.find((t) => t.id === id);
  if (!tier) throw new Error(`Unknown tier: ${id}`);
  return tier;
}

export type SizeBandId = 'standard' | 'large' | 'estate';

export type SizeBand = {
  id: SizeBandId;
  label: string;
  /** Plain-language definition. Public — shown on /memberships and under the picker in admin. */
  definition: string;
  /** Flat monthly adder in cents, on top of the tier base. Identical for Seasons and Seasons+. */
  adderCents: number;
};

/**
 * Published tier prices are for a Standard lot. The satellite measure plus a
 * drive-by assigns one band, once, at the quote. The adder is flat and monthly,
 * never a Stripe line item, and a member's price never moves mid-season.
 * Cottage Watch is unaffected — it is quoted as a range already.
 */
export const SIZE_BANDS: readonly SizeBand[] = [
  {
    id: 'standard',
    label: 'Standard',
    definition: 'One- or two-car driveway, lawn under about 5,000 sq ft.',
    adderCents: 0,
  },
  {
    id: 'large',
    label: 'Large',
    definition: 'Double-wide or long driveway, or a lawn around 5,000–10,000 sq ft.',
    adderCents: 2500,
  },
  {
    id: 'estate',
    label: 'Estate',
    definition: 'Anything bigger — a long rural driveway, a circular drive, or a lawn over about 10,000 sq ft.',
    adderCents: 5000,
  },
] as const;

export function getSizeBand(id: SizeBandId): SizeBand {
  const band = SIZE_BANDS.find((b) => b.id === id);
  if (!band) throw new Error(`Unknown size band: ${id}`);
  return band;
}

/** Flat monthly adder in cents for a band. Unknown ids fall back to $0. */
export function bandAdderCents(id: SizeBandId): number {
  return SIZE_BANDS.find((b) => b.id === id)?.adderCents ?? 0;
}

/** Member-only add-on services. Prices pre-tax, in cents. */
export const ADD_ONS = {
  handyman: {
    label: 'Handyman small jobs',
    hourlyCents: 7500,
    minimumHours: 1,
    note: 'Grab bars, furnace filters, CO detector batteries, a sticking door. One-hour minimum. No electrical, plumbing or HVAC beyond the basics.',
  },
  junk: {
    label: 'Junk & downsizing runs',
    loads: [
      { label: 'Quarter load', cents: 8900 },
      { label: 'Half load', cents: 14900 },
      { label: 'Three-quarter load', cents: 24900 },
      { label: 'Full load', cents: 39900 },
    ],
    note: 'Disposal fees included.',
  },
  christmas_lights: {
    label: 'Christmas lights',
    fromCents: 65000,
    note: 'Install, seasonal maintenance and take-down.',
  },
  gutter_guards: {
    label: 'Eavestrough guards',
    note: 'Quoted per property after a look at the roofline.',
  },
} as const;

/** Things we deliberately do not sell. Copy on /memberships depends on this list. */
export const NEVER_OFFERED = [
  {
    what: 'Pesticide or weed spraying',
    why: 'That legally requires a licensed exterminator in Ontario, and we stay on the maintenance side of that line.',
  },
  { what: 'Window cleaning', why: 'Not during the pilot season — we’d rather do a few things properly.' },
  { what: 'Personal care or health monitoring', why: 'We look after the property. Care is somebody else’s trade.' },
] as const;

/** Trust pillars, repeated across the site. */
export const TRUST_PILLARS = [
  { title: 'Police-checked', body: 'The same two faces every visit. You’ll know who’s in your driveway.' },
  { title: 'Insured and bonded', body: 'We’ll show you the certificate before you sign anything.' },
  {
    title: 'Billed monthly, never a season ahead',
    body: 'You pay after the work, one month at a time. Cancel any time.',
  },
  { title: 'A local family', body: 'We live here. Our own cottage is on St. Joseph Island.' },
] as const;

export const COPY = {
  heroHeadline: 'Your lawn. Your leaves. Your eavestroughs. Your driveway. One local team, fall to spring.',
  photoPromise: 'A photo to your phone after every visit.',
  weJustCome: 'We just come.',
  familyLine: 'It’s the text that replaces the worry.',
  monthlyLine: 'Billed monthly, never a season ahead.',
  ridgeLine: 'The ridge the city plow leaves: included, every time.',
  waitlistLine: 'We’re full this winter; you’re first on the spring list.',
  foundingLine: `Founding season ${PILOT.seasonLabel} · ${PILOT.memberCap} memberships only`,
  trustStrip: 'Insured · Police-checked · Billed monthly, never a season ahead',
  /** The one and only size-band footnote. Render it, never retype it. */
  sizeBandFootnote:
    'Prices are for a standard city lot — a one- or two-car driveway and a typical lawn. Larger properties add a flat $25–50 a month; we confirm your exact price with a free quote before you join, and it never changes mid-season.',
} as const;

/** Plain-language help text shown beside the phone number on error states. */
export const HELP_LINE = `Rather talk to a person? Call or text ${BUSINESS.phone}, ${BUSINESS.hours}.`;
