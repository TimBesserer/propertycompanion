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
  phone: '(249) 493-4131',
  phoneHref: 'tel:+12494934131',
  hours: '7am–9pm, seven days',
  email: 'hello@propertycompanion.ca',
  etransferEmail: 'hello@propertycompanion.ca',
} as const;

/**
 * The launch. Rebaselined 2026-08-09: winter 2026-27 is skipped and the
 * business opens with a spring lawn launch. Day one is the April 2027 cleanup
 * round; the launch year runs April 2027 – March 2028.
 *
 * `seasonLabel` is internal gates copy and must not appear on the marketing
 * site. `serviceStartLabel` and `firstVisitLabel` are customer-facing.
 */
export const LAUNCH = {
  seasonLabel: 'April 2027 – March 2028',
  serviceStartLabel: 'April 2027',
  firstVisitLabel: 'the spring cleanup in April 2027',
  /**
   * How many memberships get the founding rate. This is a pricing cohort, not
   * a cap on the route — after the first {@link LAUNCH.foundingCap} we keep
   * selling at the regular price (the October 2027 push does exactly that).
   */
  foundingCap: 25,
  /** Demand gate: confirmed home members by 15 December 2027. */
  memberGate: 30,
  /**
   * Homes one truck can clear inside the 5-hour storm window. This — not the
   * founding cohort — is what "the route is full" means, and hitting it is
   * what triggers the tractor decision.
   */
  routeCapHomes: 32,
  snowTriggerCm: 5,
} as const;

export type TierId = 'seasons' | 'seasons_plus' | 'cottage_watch';

export type Tier = {
  id: TierId;
  name: string;
  /**
   * Monthly price in integer cents, pre-tax — the FOUNDING rate the first
   * {@link LAUNCH.foundingCap} members pay, locked for their entire first year.
   * Cottage Watch is a range — this is the entry point.
   */
  monthlyCents: number;
  /** Upper bound for ranged tiers; equal to monthlyCents for fixed tiers. */
  monthlyMaxCents: number;
  /**
   * The regular (standard) monthly price in cents, from the financial model's
   * full-service pricing. Shown struck through beside the founding rate while
   * founding spots remain. Equal to monthlyCents when there is no discount
   * (Cottage Watch). Never charge this during the founding year.
   */
  standardMonthlyCents: number;
  /** The small line under the tier name on the card. */
  tagline: string;
  /** The small note beside the price. */
  priceNote: string;
  ctaLabel: string;
  /**
   * The bullets on the tier card. Ordered the way a member meets the service:
   * spring first, because April 2027 is day one.
   */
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
    standardMonthlyCents: 16500,
    propertyType: 'home',
    tagline: 'The essentials, every season',
    priceNote: 'every month, all year',
    ctaLabel: 'Reserve my spot',
    features: [
      'Spring cleanup in April — winter sand and debris off the lawn and beds',
      'Lawn cut as it needs it, May to mid-October — we watch the grass, not the calendar',
      'Full leaf cleanup in the fall, before the snow flies',
      'Snow cleared automatically at 5 cm, every storm, all winter',
      'The ridge the city plow leaves: included, every time',
      'Front walk, steps and door paths shovelled and salted, every visit: included',
    ],
    detail: [
      'Spring cleanup in April: winter sand and debris off the lawn and beds, hauled away.',
      'Mowing from May to mid-October, as the lawn needs it — weekly in the June flush, easing off in dry spells — trimmed and blown clean.',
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
    standardMonthlyCents: 22500,
    propertyType: 'home',
    highlight: true,
    badge: 'Most popular',
    tagline: 'Most popular · the whole property',
    priceNote: 'every month, all year',
    ctaLabel: 'Reserve my spot',
    features: [
      'Everything in Seasons, plus:',
      'The full lawn program from the first spring: fertilizer spring, summer and fall, with overseeding',
      'Eavestroughs cleaned twice a year — spring, and after the leaves drop',
      'Before-and-after photos of every eavestrough clean, sent to you or the family group chat',
    ],
    detail: [
      'Everything in the Seasons membership.',
      'The full lawn program: fertilizer in spring, summer and fall, with overseeding, so the lawn comes back thicker every year.',
      'Eavestroughs cleaned out twice a year — in the spring, and again after the leaves have finished dropping — the job nobody your age should be on a ladder for.',
      'Before-and-after photos of the eavestrough clean, so you can see what came out.',
      'Priority on the storm route.',
    ],
  },
  {
    id: 'cottage_watch',
    name: 'Cottage Watch',
    monthlyCents: 9500,
    monthlyMaxCents: 13500,
    standardMonthlyCents: 9500,
    propertyType: 'cottage',
    tagline: 'For your camp on St. Joe’s',
    priceNote: '1 or 2 visits per month',
    ctaLabel: 'Watch my cottage',
    features: [
      'Walk-around and interior check: doors, windows, heat, hydro, sump',
      'Spring opening and fall closing, leak and ice-dam scan, after-storm visits',
      'Photo report to your phone after every single visit',
      'Grass cutting and arrival-day driveway clearing available as add-ons',
    ],
    detail: [
      'One or two scheduled visits a month, depending on the plan you pick.',
      'Outside: doors, windows, roofline, trees, and anything the last storm moved.',
      'Inside: heat holding, hydro on, sump working, and a proper look for leaks.',
      'Spring opening — water back on, lines checked, and the place ready for the season.',
      'Fall closing — water off and drained, and the place buttoned up for winter.',
      'An extra visit after a serious storm, at no charge.',
      'A photo report to your phone after every single visit. This is the whole product.',
      'Grass through the summer available as an add-on, quoted per property, so the place never looks empty.',
      'Winter driveway clearing for your arrival: tell us when you’re coming up and it’s clear when you get there. Quoted per property — on the island we clear for your visits, not on the storm clock.',
    ],
  },
] as const;

export function getTier(id: TierId): Tier {
  const tier = TIERS.find((t) => t.id === id);
  if (!tier) throw new Error(`Unknown tier: ${id}`);
  return tier;
}

/** True when the tier has a founding rate below the regular price. */
export function hasFoundingRate(tier: Tier): boolean {
  return tier.standardMonthlyCents > tier.monthlyCents;
}

/**
 * Whole dollars saved per month at the founding rate. Dollars, not percent, on
 * purpose: plain numbers for a senior audience, and percent-off is the prepay
 * competitors' vocabulary.
 */
export function foundingSavesDollars(tier: Tier): number {
  return Math.round((tier.standardMonthlyCents - tier.monthlyCents) / 100);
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
  { what: 'Window cleaning', why: 'Not in our first year — we’d rather do a few things properly.' },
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
  heroHeadline: 'Your lawn. Your leaves. Your eavestroughs. Your driveway. One local team, every season.',
  photoPromise: 'A photo to your phone after every visit.',
  weJustCome: 'We just come.',
  familyLine: 'It’s the text that replaces the worry.',
  monthlyLine: 'Billed monthly, never a season ahead.',
  ridgeLine: 'The ridge the city plow leaves: included, every time.',
  waitlistLine: 'The route is full for this season; you’re first on the list when the next spot opens.',
  foundingLine: `Founding rate · first ${LAUNCH.foundingCap} memberships · service starts ${LAUNCH.serviceStartLabel}`,
  /** The one-line answer to "when do you actually start?". Render it, never retype it. */
  serviceStartLine: `Reserve now, nothing charged today — we start with ${LAUNCH.firstVisitLabel}.`,
  /** Under the struck-through regular price on the tier cards. */
  foundingRateLine: 'Founding rate, locked for your entire first year.',
  trustStrip: 'Insured · Police-checked · Billed monthly, never a season ahead',
  /** The one and only size-band footnote. Render it, never retype it. */
  sizeBandFootnote:
    'Prices are for a standard city lot — a one- or two-car driveway and a typical lawn. Larger properties add a flat $25–50 a month; we confirm your exact price with a free quote before you join, and it never changes mid-season.',
} as const;

/** Plain-language help text shown beside the phone number on error states. */
export const HELP_LINE = `Rather talk to a person? Call or text ${BUSINESS.phone}, ${BUSINESS.hours}.`;
