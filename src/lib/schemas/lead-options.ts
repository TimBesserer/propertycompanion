/**
 * The form's option lists and label helper, kept free of Zod so the client
 * bundle doesn't ship a validation library it never runs. `lead.ts` builds the
 * schemas on top of these.
 */

export const SERVICE_OPTIONS = [
  { value: 'seasons', label: 'Seasons membership (my home)' },
  { value: 'seasons_plus', label: 'Seasons+ membership (my home)' },
  { value: 'parents', label: 'A membership for my parents’ home' },
  { value: 'cottage_watch', label: 'Cottage Watch (St. Joe’s / area)' },
  { value: 'not_sure', label: 'Not sure yet, let’s talk' },
] as const;

export type ServiceValue = (typeof SERVICE_OPTIONS)[number]['value'];

export const AREA_OPTIONS = [
  { value: 'soo', label: 'Sault Ste. Marie' },
  { value: 'st_joseph', label: 'St. Joseph Island' },
] as const;

export function serviceLabel(value: string | null | undefined): string {
  if (!value) return 'Not specified';
  const waitlist = value.startsWith('waitlist:') ? value.slice('waitlist:'.length) : null;
  const key = waitlist ?? value;
  if (key === 'contact') return 'Message from the contact page';
  const match = SERVICE_OPTIONS.find((o) => o.value === key);
  const label = match?.label ?? key;
  return waitlist ? `Spring waitlist — ${label}` : label;
}
