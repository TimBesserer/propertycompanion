import type { VisitStatus, VisitType } from '@/types/domain';

/**
 * Plain language, one place. "eavestrough" is a database value; "Eavestroughs
 * cleaned" is what a person reads. Never render a raw enum to a client.
 */
export const VISIT_TYPE_LABELS: Record<VisitType, string> = {
  mow: 'Lawn cut',
  fertilize: 'Fertilizer and overseeding',
  leaf_cleanup: 'Leaf cleanup',
  eavestrough: 'Eavestroughs cleaned',
  snow: 'Snow cleared',
  cottage_check: 'Property Watch',
  handyman: 'Handyman visit',
  junk: 'Junk removal',
  christmas_lights: 'Christmas lights',
  other: 'Visit',
};

/** The fuller sentence used on cards and in report emails. */
export const VISIT_TYPE_SUMMARIES: Record<VisitType, string> = {
  mow: 'Lawn cut, trimmed and blown clean',
  fertilize: 'Fertilizer and overseeding put down',
  leaf_cleanup: 'Leaves cleared and hauled away',
  eavestrough: 'Eavestroughs cleaned out and downspouts flushed',
  snow: 'Snow cleared — driveway, ridge, front walk salted',
  cottage_check: 'Property checked: security, heat, sump, leaks',
  handyman: 'Handyman job done',
  junk: 'Junk removed and disposed of',
  christmas_lights: 'Christmas lights looked after',
  other: 'Visit completed',
};

/** The jobs offered when logging a visit, in the order staff reach for them. */
export const VISIT_JOB_OPTIONS: { value: VisitType; label: string }[] = [
  { value: 'cottage_check', label: 'Property Watch' },
  { value: 'mow', label: 'Lawn cut' },
  { value: 'leaf_cleanup', label: 'Spring or leaf cleanup' },
  { value: 'snow', label: 'Snow clearing' },
  { value: 'eavestrough', label: 'Eavestroughs' },
  { value: 'handyman', label: 'Handyman job' },
  { value: 'junk', label: 'Junk removal' },
  { value: 'christmas_lights', label: 'Christmas lights' },
  { value: 'other', label: 'Something else' },
];

export function visitLabel(type: string): string {
  return VISIT_TYPE_LABELS[type as VisitType] ?? VISIT_TYPE_LABELS.other;
}

export function visitSummary(type: string): string {
  return VISIT_TYPE_SUMMARIES[type as VisitType] ?? VISIT_TYPE_SUMMARIES.other;
}

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  scheduled: 'Scheduled',
  dispatched: 'On the way',
  in_progress: 'In progress',
  done: 'Done',
  skipped: 'Skipped',
};

export function visitStatusLabel(status: string): string {
  return VISIT_STATUS_LABELS[status as VisitStatus] ?? status;
}

const TZ = 'America/Toronto';

/** Everything is stored UTC and displayed in Sault Ste. Marie time. */
export function formatVisitDate(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-CA', { dateStyle: 'full', timeZone: TZ }).format(new Date(iso));
}

export function formatVisitDateShort(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', timeZone: TZ }).format(new Date(iso));
}

export function formatVisitTime(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-CA', { timeStyle: 'short', timeZone: TZ }).format(new Date(iso));
}

export function monthKey(iso: string | null): string {
  if (!iso) return 'Not yet scheduled';
  return new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric', timeZone: TZ }).format(new Date(iso));
}
