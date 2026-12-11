import { BUSINESS, COPY, LAUNCH, LAWN, NEVER_OFFERED, SERVICE_STARTS, getTier } from '@/lib/constants';
import { FAQS } from '@/lib/faq';
import { SITE_URL } from '@/lib/seo';
import { lowerFirst } from '@/lib/schemas/lead-options';

/**
 * /llms.txt — a plain-markdown summary of the business for LLM crawlers and
 * AI assistants (the llms.txt convention). Built from lib/constants and
 * lib/faq at build time, so it can never drift from the site itself.
 *
 * No prices: since 2026-12-11 both services are quoted per property.
 */
export const dynamic = 'force-static';

export function GET(): Response {
  const watch = getTier('cottage_watch');

  const text = `# ${BUSINESS.name} (${BUSINESS.tagline})

> Property Watch and lawn care for ${BUSINESS.legalArea}, Canada. We check empty homes and cottages every week or every two weeks, inside and out, and email a photo report to the owner (and their family, if they choose) after every visit. Lawn care, priced per cut, starts ${LAUNCH.serviceStartLabel}. Built for seniors, snowbirds, cottage owners, and families managing a parent's house from out of town. Billed monthly after the work; cancel anytime.

Service area: homes and cottages in Sault Ste. Marie, on St. Joseph Island, and along Highway 17 East between them (Echo Bay, Laird, Desbarats), Ontario.
Phone: ${BUSINESS.phone} (call or text, ${BUSINESS.hours}). Email: ${BUSINESS.email}.
${COPY.serviceStartLine}

## ${watch.name} (${lowerFirst(SERVICE_STARTS.propertyWatch)})

${watch.tagline}. ${COPY.quotedLine}.

${watch.detail.map((d) => `- ${d}`).join('\n')}

Most insurers expect someone to check an empty house while the owner is away; every visit is dated and photographed.

## ${LAWN.name} (${lowerFirst(SERVICE_STARTS.lawnCare)})

${LAWN.tagline}. ${LAWN.priceNote}.

- ${LAWN.cleanup.title}: ${LAWN.cleanup.body}
- ${LAWN.cuts.title}: ${LAWN.cuts.body}
- ${LAWN.preArrival.title}: ${LAWN.preArrival.body}
- ${LAWN.quote.title}: ${LAWN.quote.body}

## Paying

${COPY.paymentLine} No contract. Cancelling takes one call or text.

Referral credit: ${COPY.referralLine}

## What we deliberately don't do

${NEVER_OFFERED.map((n) => `- ${n.what}: ${n.why}`).join('\n')}

## Frequently asked questions

${FAQS.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}

## Pages

- [Home](${SITE_URL}/): Property Watch and Lawn Care at a glance
- [Property Watch](${SITE_URL}/property-watch): what a check covers, how often, and what happens if we find a problem
- [Lawn Care](${SITE_URL}/lawn-care): spring cleanup, cuts priced per cut, and the pre-arrival cut
- [For families](${SITE_URL}/families): watching a parent's house while they winter away
- [FAQ](${SITE_URL}/faq): plain answers, including how to cancel
- [Contact](${SITE_URL}/contact): phone, text and email
- [Reserve](${SITE_URL}/reserve): the reservation form
`;

  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
