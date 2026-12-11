import type { Metadata } from 'next';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { ReserveForm } from '@/components/marketing/ReserveForm';
import { COPY } from '@/lib/constants';
import { isWaitlistMode } from '@/lib/settings';
import { SERVICE_OPTIONS, type CurrentServiceValue } from '@/lib/schemas/lead-options';

export const metadata: Metadata = {
  title: 'Reserve your spot',
  description:
    'Reserve Property Watch for an empty home or cottage in Sault Ste. Marie, on St. Joseph Island or along Highway 17 in between, or lawn care from April 2027. Quoted per property, nothing charged today, billed monthly.',
  alternates: { canonical: '/reserve' },
};

// Waitlist mode is a setting staff flip from /admin/leads; the copy has to
// follow it without a deploy, so this page renders per request.
export const dynamic = 'force-dynamic';

/**
 * Old links and printed material still carry the retired tier ids. Map them
 * onto today's choices rather than dropping people on "not sure".
 */
const LEGACY_TIER_PARAM: Record<string, CurrentServiceValue> = {
  cottage_watch: 'property_watch',
  parents: 'property_watch',
  seasons: 'lawn_care',
  seasons_plus: 'lawn_care',
};

function toService(tier: string | undefined): CurrentServiceValue {
  const match = SERVICE_OPTIONS.find((o) => o.value === tier);
  if (match) return match.value;
  return (tier && LEGACY_TIER_PARAM[tier]) || 'not_sure';
}

export default async function ReservePage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier } = await searchParams;
  const waitlist = await isWaitlistMode();

  return (
    <div className="py-12">
      <div className="container-pc max-w-3xl">
        <h1 className="text-4xl">{waitlist ? 'Join the waitlist' : 'Reserve your spot'}</h1>

        {waitlist ? (
          <p className="mt-5 text-lg">
            {COPY.waitlistLine} Leave us your details and you’ll be at the top of the list when a spot opens, before we
            advertise anywhere.
          </p>
        ) : (
          <>
            <p className="mt-5 text-lg">
              Tell us where the property is and what you need. We’ll take a quick look at it, work out a price, and call
              you back, usually within the hour. Both services are {COPY.quotedLine.toLowerCase()}.
            </p>
            <p className="mt-4 text-lg">
              <strong>{COPY.serviceStartLine}</strong> {COPY.monthlyLine}
            </p>
          </>
        )}

        <div className="mt-8">
          <ReserveForm defaultService={toService(tier)} forParents={tier === 'parents'} waitlist={waitlist} />
        </div>

        <p className="mt-8 text-center text-slate">
          Rather do it on the phone? Most people do. <PhoneLink showHours />
        </p>
      </div>
    </div>
  );
}
