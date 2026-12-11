/**
 * The form's option lists and label helper, kept free of Zod so the client
 * bundle doesn't ship a validation library it never runs. `lead.ts` builds the
 * schemas on top of these.
 */
import { SERVICE_STARTS } from '@/lib/constants';

/** "Starts April 2027" → "starts April 2027": only the first letter, so month names keep their capital. */
export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** What the reserve form offers since 2026-12-11 (prompt 13). */
export const SERVICE_OPTIONS = [
  { value: 'property_watch', label: `Property Watch (${lowerFirst(SERVICE_STARTS.propertyWatch)})` },
  { value: 'lawn_care', label: `Lawn Care (${lowerFirst(SERVICE_STARTS.lawnCare)})` },
  { value: 'both', label: 'Both: Property Watch now, Lawn Care in April' },
  { value: 'not_sure', label: 'Not sure yet, let’s talk' },
] as const;

/**
 * Values the form no longer offers but older leads carry in
 * `leads.service_interest`. Still valid input and still labelled in admin, so
 * nothing already in the table stops parsing. Never render these on the site.
 */
export const LEGACY_SERVICE_OPTIONS = [
  { value: 'seasons', label: 'Seasons membership (my home)' },
  { value: 'seasons_plus', label: 'Seasons+ membership (my home)' },
  { value: 'parents', label: 'A membership for my parents’ home' },
  { value: 'cottage_watch', label: 'Cottage Watch (St. Joe’s / area)' },
] as const;

export const SERVICE_VALUES = [
  ...SERVICE_OPTIONS.map((o) => o.value),
  ...LEGACY_SERVICE_OPTIONS.map((o) => o.value),
] as [ServiceValue, ...ServiceValue[]];

/** A choice the form offers today. */
export type CurrentServiceValue = (typeof SERVICE_OPTIONS)[number]['value'];
/** Anything a stored lead may carry, current or legacy. */
export type ServiceValue = CurrentServiceValue | (typeof LEGACY_SERVICE_OPTIONS)[number]['value'];

export const AREA_OPTIONS = [
  { value: 'soo', label: 'Sault Ste. Marie' },
  { value: 'st_joseph', label: 'St. Joseph Island, or Highway 17 East (Echo Bay, Laird, Desbarats)' },
] as const;

export function serviceLabel(value: string | null | undefined): string {
  if (!value) return 'Not specified';
  const waitlist = value.startsWith('waitlist:') ? value.slice('waitlist:'.length) : null;
  const key = waitlist ?? value;
  if (key === 'contact') return 'Message from the contact page';
  const match = [...SERVICE_OPTIONS, ...LEGACY_SERVICE_OPTIONS].find((o) => o.value === key);
  const label = match?.label ?? key;
  return waitlist ? `Spring waitlist — ${label}` : label;
}
