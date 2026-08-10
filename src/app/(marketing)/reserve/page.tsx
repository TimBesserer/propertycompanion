import type { Metadata } from 'next';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { ReserveForm } from '@/components/marketing/ReserveForm';
import { COPY, LAUNCH } from '@/lib/constants';
import { isWaitlistMode } from '@/lib/settings';
import { SERVICE_OPTIONS, type ServiceValue } from '@/lib/schemas/lead-options';

export const metadata: Metadata = {
  title: 'Reserve a founding spot',
  description:
    'Reserve one of the 25 founding memberships in Sault Ste. Marie and St. Joseph Island — founding rate locked for your first year, service starts April 2027. Nothing charged today. Billed monthly, never a season ahead.',
  alternates: { canonical: '/reserve' },
};

// Waitlist mode is a setting staff flip from /admin/leads; the copy has to
// follow it without a deploy, so this page renders per request.
export const dynamic = 'force-dynamic';

function toService(tier: string | undefined): ServiceValue {
  const match = SERVICE_OPTIONS.find((o) => o.value === tier);
  return match?.value ?? 'not_sure';
}

export default async function ReservePage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier } = await searchParams;
  const waitlist = await isWaitlistMode();

  return (
    <div className="py-12">
      <div className="container-pc max-w-3xl">
        <h1 className="text-4xl">
          {waitlist ? 'Join the waitlist' : `Reserve one of the ${LAUNCH.foundingCap} founding spots`}
        </h1>

        {waitlist ? (
          <p className="mt-5 text-lg">
            {COPY.waitlistLine} Leave us your details and you’ll be at the top of the list when we open memberships
            again — before we advertise anywhere.
          </p>
        ) : (
          <>
            <p className="mt-5 text-lg">
              Tell us where the property is and what you need. We’ll take a quick look at it, confirm your price, and
              call you back — usually within the hour.
            </p>
            <p className="mt-4 text-lg">
              <strong>{COPY.serviceStartLine}</strong> Your founding rate is held from the day you reserve and locked
              for your whole first year. {COPY.monthlyLine}
            </p>
          </>
        )}

        <div className="mt-8">
          <ReserveForm defaultService={toService(tier)} waitlist={waitlist} />
        </div>

        <p className="mt-8 text-center text-slate">
          Rather do it on the phone? Most people do. <PhoneLink showHours />
        </p>
      </div>
    </div>
  );
}
