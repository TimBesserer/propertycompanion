import type { Metadata } from 'next';
import Link from 'next/link';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getVisibleProperties, pickProperty, firstName, isFamily } from '@/lib/portal';
import { getVisitCoverPhoto, photoAlt } from '@/lib/photos';
import { PropertySelector } from '@/components/portal/PropertySelector';
import { NoPropertyYet } from '@/components/portal/EmptyPortal';
import { ButtonLink } from '@/components/ui/Button';
import { formatVisitDate, visitLabel, visitSummary } from '@/lib/visit-labels';
import { formatMonthly } from '@/lib/money';
import { getTier, LAUNCH } from '@/lib/constants';
import type { TierId } from '@/lib/constants';

export const metadata: Metadata = { title: 'Your home care', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function PortalHomePage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const profile = await requireProfile();
  const { p } = await searchParams;
  const properties = await getVisibleProperties();
  const property = pickProperty(properties, p);

  if (!property) return <NoPropertyYet />;

  const supabase = await createClient();
  const family = isFamily(profile);

  const [{ data: lastVisits }, { data: nextVisits }, { data: memberships }] = await Promise.all([
    supabase
      .from('visits')
      .select('*')
      .eq('property_id', property.id)
      .eq('status', 'done')
      .order('completed_at', { ascending: false })
      .limit(1),
    supabase
      .from('visits')
      .select('*')
      .eq('property_id', property.id)
      .in('status', ['scheduled', 'dispatched', 'in_progress'])
      .order('scheduled_for', { ascending: true })
      .limit(1),
    family
      ? Promise.resolve({ data: null })
      : supabase.from('memberships').select('*').eq('property_id', property.id).limit(1),
  ]);

  const lastVisit = lastVisits?.[0] ?? null;
  const nextVisit = nextVisits?.[0] ?? null;
  const membership = memberships?.[0] ?? null;
  const cover = lastVisit ? await getVisitCoverPhoto(lastVisit.id) : null;

  return (
    <div>
      <h1 className="text-3xl">Hello, {firstName(profile)}.</h1>
      <p className="mt-2 text-lg text-slate">{property.address}</p>

      <div className="mt-6">
        <PropertySelector properties={properties} selectedId={property.id} basePath="/portal" />
      </div>

      {/* Latest visit */}
      <section className="mt-4 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Latest visit</h2>
        {lastVisit ? (
          <div className="mt-4 sm:flex sm:gap-6">
            {cover?.thumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed URL, expires in an hour; not an optimisable static asset
              <img
                src={cover.thumbUrl}
                alt={photoAlt(cover, visitLabel(lastVisit.visit_type), formatVisitDate(lastVisit.completed_at))}
                className="mb-4 h-40 w-full rounded-card object-cover sm:mb-0 sm:h-32 sm:w-48"
                loading="lazy"
              />
            ) : null}
            <div className="flex-1">
              <p className="font-sans text-lg font-bold text-navy">{formatVisitDate(lastVisit.completed_at)}</p>
              <p className="mt-1">{lastVisit.client_visible_note || visitSummary(lastVisit.visit_type)}</p>
              <div className="mt-4">
                <ButtonLink href={`/portal/visits/${lastVisit.id}`} variant="navy">
                  See this visit
                </ButtonLink>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-3">
            Nothing yet — your first visit is coming. When it happens you’ll get a photo, and it will show up right here.
          </p>
        )}
      </section>

      {/* What's next */}
      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">What’s next</h2>
        {nextVisit ? (
          <p className="mt-3 text-lg">
            <strong>{visitLabel(nextVisit.visit_type)}</strong>
            {nextVisit.scheduled_for ? ` — ${formatVisitDate(nextVisit.scheduled_for)}` : ''}
          </p>
        ) : (
          <p className="mt-3 text-lg">
            Nothing scheduled at the minute. We come automatically whenever {LAUNCH.snowTriggerCm} cm falls — no need to
            call.
          </p>
        )}
      </section>

      {/* Membership — clients only. Family never sees this. */}
      {!family && membership ? <MembershipCard membership={membership} /> : null}
    </div>
  );
}

function MembershipCard({
  membership,
}: {
  membership: { tier: string; monthly_price_cents: number; is_founding: boolean; status: string };
}) {
  const tier = getTier(membership.tier as TierId);

  return (
    <section className="mt-6 rounded-card border border-line bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-2xl">Your membership</h2>
        {membership.is_founding ? (
          <span className="rounded-full bg-amber-deep px-3 py-1 font-sans text-[15px] font-bold uppercase text-white">
            Founding member
          </span>
        ) : null}
      </div>

      <p className="mt-3 font-sans text-xl font-bold text-navy">{tier.name}</p>
      <p className="font-sans text-lg text-navy">{formatMonthly(membership.monthly_price_cents)}</p>

      <ul className="mt-4 space-y-2">
        {tier.features.slice(0, 4).map((feature) => (
          <li key={feature} className="relative pl-8">
            <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
              ✓
            </span>
            {feature}
          </li>
        ))}
      </ul>

      <p className="mt-5 text-slate">
        Billed monthly, after the work — never a season ahead. You can stop any time:{' '}
        <Link href="/portal/billing" className="font-sans font-bold underline underline-offset-4">
          see billing and cancelling
        </Link>
        .
      </p>
    </section>
  );
}
