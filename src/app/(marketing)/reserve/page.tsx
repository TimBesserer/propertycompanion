import type { Metadata } from 'next';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { COPY, PILOT } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Reserve a founding spot',
  description:
    'Reserve one of the 25 founding memberships for the 2026–27 season in Sault Ste. Marie and St. Joseph Island. Billed monthly, never a season ahead.',
  alternates: { canonical: '/reserve' },
};

export default function ReservePage() {
  return (
    <div className="py-12">
      <div className="container-pc max-w-3xl">
        <h1 className="text-4xl">Reserve one of the {PILOT.memberCap} founding spots</h1>
        <p className="mt-5 text-lg">
          Tell us where the property is and what you need. We’ll take a quick look at it, confirm your price, and call
          you back — usually within the hour. Nothing is charged today. {COPY.monthlyLine}
        </p>

        {/* The reservation form lands here in prompt 04. */}
        <div className="mt-8 rounded-card border border-line bg-white p-7">
          <p>
            Rather do it on the phone? Most people do. Call or text <PhoneLink showHours /> and we’ll sort it out in five
            minutes.
          </p>
        </div>
      </div>
    </div>
  );
}
