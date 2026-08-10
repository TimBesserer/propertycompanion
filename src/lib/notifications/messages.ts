import { BUSINESS } from '@/lib/constants';

/**
 * SMS copy, all in one place.
 *
 * Rules of thumb: one message, no links except the one that matters, plain
 * words, and never a tone that reads as automated debt collection. These go to
 * 80-year-olds who will text back "thank you" — and a human answers that.
 */

export function dispatchSms(): string {
  return `Property Companion: the snow's here — we're coming today. Your driveway, ridge and walk will be cleared and you'll get a photo when it's done. No need to call.`;
}

export function dispatchEmailBody(triggerNote: string | null): string {
  return [
    `The snow's here${triggerNote ? ` — ${triggerNote}` : ''}, and we're coming today.`,
    '',
    'Your driveway, the ridge the city plow leaves, and the walk to your door will all be cleared and salted.',
    'You will get a photo when it is done. There is no need to call us.',
    '',
    `Anything unusual we should know about today? Call or text ${BUSINESS.phone}.`,
  ].join('\n');
}

export function visitReportSms(address: string, note: string, visitUrl: string): string {
  // Keep it under one segment where we can: address + what we did + the link.
  return `Done at ${address} — ${note} Photos: ${visitUrl}`;
}

export function paymentNudgeSms(periodLabel: string, amount: string, etransferEmail: string): string {
  return `Property Companion: just a note that ${periodLabel} (${amount}) is still outstanding. E-transfer to ${etransferEmail} whenever suits, or call ${BUSINESS.phone}. No rush.`;
}

export function reviewAskSms(address: string, reviewUrl: string): string {
  return `It's been a good season at ${address}. If you're happy with the work, a Google review helps our small family business more than any ad: ${reviewUrl}`;
}

export function referralAskSms(): string {
  return `Property Companion: we're planning next season's route. Who on your street needs this? Text us a name and we'll take it from there — and thank you.`;
}

export function conversionAskSms(): string {
  return `Property Companion: your founding year is up at the end of March, so from April the membership moves to the regular rate. Same two faces, same rhythm, still monthly, still cancel anytime. Call or text ${BUSINESS.phone} if you'd like to talk it through.`;
}

export const CAMPAIGNS = {
  review: {
    id: 'review' as const,
    name: 'Review ask',
    blurb: 'Only members with three or more completed visits. Never sent twice. Target: 20+ by 31 Mar 2028.',
    minVisits: 3,
    needsReviewUrl: true,
  },
  referral: {
    id: 'referral' as const,
    name: 'February referral ask',
    blurb: 'Who on your street needs this next year? The reply is a phone call, not a form.',
    minVisits: 1,
    needsReviewUrl: false,
  },
  conversion: {
    id: 'conversion' as const,
    name: 'February founding-rate step-up',
    blurb: 'The founding year ends 31 March. Says plainly what April costs, and invites a reply. Gate: 75%+ stay.',
    minVisits: 1,
    needsReviewUrl: false,
  },
} as const;

export type CampaignId = keyof typeof CAMPAIGNS;
