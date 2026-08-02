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
  blurb: string;
  features: string[];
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
    blurb: 'Lawn in the fall, snow all winter. The whole property, one membership.',
    features: [
      'Biweekly mowing, September to mid-October',
      'Full fall leaf cleanup',
      'Snow cleared automatically at 5 cm — including the plow ridge',
      'Front walk, steps and door paths shovelled and salted every visit',
      'A text when we’re dispatched, a photo when it’s done',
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
    blurb: 'Everything in Seasons, plus the two jobs nobody wants to climb a ladder for.',
    features: [
      'Everything in Seasons',
      'Fall fertilizer and overseeding',
      'Eavestroughs cleaned after leaf drop, with before-and-after photos',
      'Priority scheduling on storm days',
    ],
  },
  {
    id: 'cottage_watch',
    name: 'Cottage Watch',
    monthlyCents: 9500,
    monthlyMaxCents: 13500,
    propertyType: 'cottage',
    blurb: 'St. Joseph Island and area. Eyes on your place when you can’t be there.',
    features: [
      'One or two scheduled checks a month',
      'Security, heat, sump and a leak scan every visit',
      'Post-storm roof and tree check',
      'Fall closing',
      'A photo report every single visit',
      'Grass and winter driveway available as add-ons',
    ],
  },
] as const;

export function getTier(id: TierId): Tier {
  const tier = TIERS.find((t) => t.id === id);
  if (!tier) throw new Error(`Unknown tier: ${id}`);
  return tier;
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
} as const;

/** Plain-language help text shown beside the phone number on error states. */
export const HELP_LINE = `Rather talk to a person? Call or text ${BUSINESS.phone}, ${BUSINESS.hours}.`;
