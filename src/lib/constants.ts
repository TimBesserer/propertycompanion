/**
 * Single source of truth for business facts, pricing and copy fragments.
 * Marketing pages, the portal, Stripe setup and seed data all read from here —
 * change a price once, it changes everywhere.
 *
 * Repositioned 2026-12-11 (prompt 13): the site sells Property Watch (the
 * `cottage_watch` tier, available now) and Lawn Care (per cut, from April 2027).
 * Neither shows a price on the site — both are quoted per property. The Seasons
 * and Seasons+ tiers, their founding rates and the size bands stay here for
 * history, Stripe setup and seed data; nothing under (marketing) renders them.
 */

export const BUSINESS = {
  name: 'Property Companion',
  tagline: 'Watched, cut and cared for',
  legalArea: 'Sault Ste. Marie, St. Joseph Island and Highway 17 East, Ontario',
  serviceAreas: ['Sault Ste. Marie', 'St. Joseph Island', 'Echo Bay', 'Laird', 'Desbarats'],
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
  /** Longer inclusion list (Property Watch page, llms.txt). */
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
    // Internal id stays `cottage_watch` (memberships rows, Stripe metadata,
    // seed data). Customer-facing name since 2026-12-11: Property Watch.
    // The cents above are history and Stripe setup only. The site shows
    // `priceNote`, never a number.
    id: 'cottage_watch',
    name: 'Property Watch',
    monthlyCents: 9500,
    monthlyMaxCents: 13500,
    standardMonthlyCents: 9500,
    propertyType: 'cottage',
    tagline: 'For empty homes and cottages, in the Soo and on St. Joe’s',
    priceNote: 'Quoted per property',
    ctaLabel: 'Watch my place',
    features: [
      'A check every week or every two weeks, on a schedule you pick',
      'A walk around the outside, then inside: heat, propane, doors, windows, leaks',
      'A photo report emailed to you and your family after every visit.',
      'A cleared path to the door and the propane tank, and the end of the driveway, as a quoted add-on',
    ],
    detail: [
      'Homes and cottages in Sault Ste. Marie, on St. Joseph Island, and along Highway 17 in between (Echo Bay, Laird, Desbarats), checked every week or every two weeks.',
      'Outside: a walk all the way around. Doors, windows, the roofline, and anything the wind moved.',
      'Inside: the heat running and the thermostat reading photographed, the propane level, doors and windows locked, and a proper look for leaks.',
      'If something is wrong, we call you first. If you’d like, we also call your heating or propane company and let them in, at no extra charge.',
      'A photo report emailed to you, and to anyone in the family you name, after every single visit.',
      'A short text when we’ve been, so you know the report is waiting.',
      'Add-on: a blown path to the door and the propane tank, and the end of the driveway cleared. Quoted per property.',
    ],
  },
] as const;

export function getTier(id: TierId): Tier {
  const tier = TIERS.find((t) => t.id === id);
  if (!tier) throw new Error(`Unknown tier: ${id}`);
  return tier;
}

/**
 * When each service starts, in the words the reserve form and the pages use.
 * Property Watch is available now; Lawn Care opens with the April 2027 round.
 */
export const SERVICE_STARTS = {
  lawnCare: `Starts ${LAUNCH.serviceStartLabel}`,
} as const;

/**
 * Lawn Care, from April 2027: spring cleanup and cuts, priced per cut and
 * quoted per property after a look. No tier, no monthly price, no number on
 * the site, because cottage lawns vary too much.
 */
export const LAWN = {
  name: 'Lawn Care',
  tagline: 'Spring cleanup and cuts, priced per cut',
  priceNote: 'Quoted per property, per cut',
  ctaLabel: 'Reserve for April',
  summary:
    'Spring cleanup and lawn cuts, from April 2027. You pay per cut, and we quote your price after we’ve had a look at the place.',
  cleanup: {
    title: 'Spring cleanup',
    body: 'In April we take the winter off the lawn: sand, branches, leaves and whatever the snowbanks left behind, raked up and hauled away.',
  },
  cuts: {
    title: 'Cuts, priced per cut',
    body: 'We cut as the lawn needs it: weekly when it’s growing hard in June, less in a dry spell. Trimmed and blown clean. One price per cut, so you only pay for the cuts we do.',
  },
  preArrival: {
    title: 'The pre-arrival cut',
    body: 'Coming up to the cottage for the summer? We do a cut or two before you arrive, so the place looks lived in and your first weekend doesn’t start with a mower. Tell us when you’re coming and we work back from that.',
  },
  quote: {
    title: 'How the quote works',
    body: 'Lawns up here vary a lot: a flat city lot, a hill down to the water, a field with rocks in it. So we look first, from the satellite photo and then a drive-by, and give you one price per cut and one for the spring cleanup before you agree to anything. The quote is free.',
  },
  includes: [
    'Spring cleanup in April: winter debris off the lawn and beds, hauled away',
    'Cuts as the lawn needs them, trimmed and blown clean',
    'A pre-arrival cut or two before cottage owners come up for the summer',
    'A photo emailed to you after every visit',
  ],
} as const;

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
  /** Plain-language definition, shown under the picker in admin. Off the public site since 2026-12-11. */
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

/** Things we deliberately do not sell. /lawn-care and llms.txt render this list. */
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
    title: 'Billed monthly',
    body: 'You pay after the work, one month at a time. Paying the season up front is there if you want it, never required. Cancel any time.',
  },
  { title: 'A local family', body: 'We live here. Our own cottage is on St. Joseph Island.' },
] as const;

export const COPY = {
  heroHeadline: 'Away this winter? We check on the house and send you the photos.',
  heroSub:
    'Property Watch for empty homes and cottages in Sault Ste. Marie, on St. Joseph Island, and along Highway 17 in between (Echo Bay, Laird, Desbarats). Every week or every two weeks we walk around the place, go inside, check the heat, the propane, the doors and the windows, and email you the photos.',
  photoPromise: 'Photos by email after every visit.',
  weJustCome: 'We just come.',
  familyLine: 'It’s the email that replaces the worry.',
  monthlyLine: 'Billed monthly. Nobody has to pay a season ahead.',
  /** Both services carry this instead of a price. Render it, never retype it. */
  quotedLine: 'Quoted per property',
  /** How Property Watch is paid for. Words only: no percent, no number. */
  paymentLine:
    'Billed monthly, after the work. If you’d rather pay the season up front, or half now and half later, it costs a little less. That’s your choice, and never required.',
  referralLine: '$50 off for each neighbour you refer who signs.',
  waitlistLine: 'The route is full for this season; you’re first on the list when the next spot opens.',
  /** The one-line answer to "when do you actually start?". Render it, never retype it. */
  serviceStartLine: `Reserve now, nothing charged today. Property Watch starts once we’ve seen the place and sorted out the keys; lawn care starts with ${LAUNCH.firstVisitLabel}.`,
  trustStrip: 'Insured · Police-checked · Billed monthly · Cancel anytime',
} as const;

/** Plain-language help text shown beside the phone number on error states. */
export const HELP_LINE = `Rather talk to a person? Call or text ${BUSINESS.phone}, ${BUSINESS.hours}.`;

/**
 * Staff-area switches (2026-12-22). The staff area was cut back to the basics
 * while the business works out what it offers: add a client, keep a work log
 * of visits with photos and notes, and read the leads from the website.
 * Everything below is built and still in the repo; flip a switch to true to
 * bring that part back.
 */
export const ADMIN_FEATURES = {
  /** Billing tab, /admin/billing, invoices and card setup on the client page. */
  billing: false,
  /** Storm dispatch: the Dispatch tab, route pages and the Start step on a visit. */
  dispatch: false,
  /** The separate Add-ons tab. Handyman, junk and the like are logged as visits. */
  addOns: false,
  /** SMS campaigns and the replies inbox. */
  campaigns: false,
  /** Tiers, monthly rates, size bands and membership status. */
  memberships: false,
  /** Plow route order on the client page. */
  routeOrder: false,
  /** The launch-gates scoreboard on the Today page. */
  launchGates: false,
} as const;
