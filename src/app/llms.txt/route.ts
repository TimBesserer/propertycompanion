import { ADD_ONS, BUSINESS, COPY, LAUNCH, NEVER_OFFERED, SIZE_BANDS, TIERS, hasFoundingRate } from '@/lib/constants';
import { FAQS } from '@/lib/faq';
import { formatCentsShort, formatMonthly, formatMonthlyRange } from '@/lib/money';
import { SITE_URL } from '@/lib/seo';

/**
 * /llms.txt — a plain-markdown summary of the business for LLM crawlers and
 * AI assistants (the llms.txt convention). Built from lib/constants and
 * lib/faq at build time, so it can never drift from the site itself.
 */
export const dynamic = 'force-static';

function tierBlock(tier: (typeof TIERS)[number]): string {
  const price =
    tier.monthlyCents === tier.monthlyMaxCents
      ? formatMonthly(tier.monthlyCents)
      : formatMonthlyRange(tier.monthlyCents, tier.monthlyMaxCents);
  const founding = hasFoundingRate(tier)
    ? ` (founding rate for the first ${LAUNCH.foundingCap} memberships; regular price ${formatMonthly(tier.standardMonthlyCents)})`
    : '';
  return [`### ${tier.name} — ${price}${founding}`, '', tier.tagline + '.', '', ...tier.detail.map((d) => `- ${d}`)].join(
    '\n',
  );
}

export function GET(): Response {
  const text = `# ${BUSINESS.name} (${BUSINESS.tagline})

> Year-round home care membership for ${BUSINESS.legalArea}, Canada. Lawn cut and fed, leaves cleaned up, eavestroughs cleared, snow removed automatically at ${LAUNCH.snowTriggerCm} cm with the city plow ridge included — and a photo report to the client (and their family, if they choose) after every visit. Built for seniors aging at home and for families managing a parent's house or a cottage from out of town. Billed monthly after the work; nobody ever pays a season ahead. Cancel anytime.

Service area: Sault Ste. Marie, Ontario (full memberships) and St. Joseph Island, Ontario (Cottage Watch).
Phone: ${BUSINESS.phone} (call or text, ${BUSINESS.hours}). Email: ${BUSINESS.email}.
Service starts with ${LAUNCH.firstVisitLabel}; memberships are open to reserve now and nothing is charged before the first visit.
Founding rate: the first ${LAUNCH.foundingCap} memberships pay it, locked for their entire first year; it stays theirs as long as the membership stays active. After the first ${LAUNCH.foundingCap}, memberships stay open at the regular price until the route is full.

## Memberships

All prices are per month in Canadian dollars, plus 13% HST, year-round. ${COPY.sizeBandFootnote}

${TIERS.map(tierBlock).join('\n\n')}

### Property size bands

${SIZE_BANDS.map((b) => `- ${b.label} (+${formatCentsShort(b.adderCents)}/month): ${b.definition}`).join('\n')}

## Member add-ons

- ${ADD_ONS.handyman.label}: ${formatCentsShort(ADD_ONS.handyman.hourlyCents)}/hour, ${ADD_ONS.handyman.minimumHours}-hour minimum. ${ADD_ONS.handyman.note}
- ${ADD_ONS.junk.label}: ${ADD_ONS.junk.loads.map((l) => `${l.label} ${formatCentsShort(l.cents)}`).join(', ')}. ${ADD_ONS.junk.note}
- ${ADD_ONS.christmas_lights.label}: from ${formatCentsShort(ADD_ONS.christmas_lights.fromCents)}. ${ADD_ONS.christmas_lights.note}
- ${ADD_ONS.gutter_guards.label}: ${ADD_ONS.gutter_guards.note}

## What we deliberately don't do

${NEVER_OFFERED.map((n) => `- ${n.what}: ${n.why}`).join('\n')}

## How it works

1. Join in one call — phone, text, or the reservation form. Price confirmed with a free quote before joining; it never changes mid-season. Nothing is charged at reservation.
2. We just come — starting with the April cleanup, then summer cuts as the lawn needs them, fall fertilizer/leaves/eavestroughs, and winter snow clearing dispatched automatically at ${LAUNCH.snowTriggerCm} cm.
3. A photo to your phone after every visit — and to a family member's phone anywhere in the world, if the client opts in. Family never see billing.

Billing is monthly, after the work, by card or e-transfer. No prepayment, no contracts, no seasonal lock-in. Cancelling takes one call or one button in the member portal.

## Frequently asked questions

${FAQS.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}

## Pages

- [Home](${SITE_URL}/): what the membership is and how it works
- [Memberships & prices](${SITE_URL}/memberships): all three memberships in full detail
- [Cottage Watch](${SITE_URL}/cottage-watch): cottage checks on St. Joseph Island
- [For families away](${SITE_URL}/families): set it up for your parents from anywhere
- [FAQ](${SITE_URL}/faq): plain answers, including how to cancel
- [Contact](${SITE_URL}/contact): phone, text and email
- [Reserve a founding spot](${SITE_URL}/reserve): the reservation form
`;

  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
