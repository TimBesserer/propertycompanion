import type { Metadata } from 'next';
import Link from 'next/link';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getVisibleProperties, pickProperty } from '@/lib/portal';
import { getPhotosForVisits, photoAlt } from '@/lib/photos';
import { PropertySelector } from '@/components/portal/PropertySelector';
import { NoPropertyYet } from '@/components/portal/EmptyPortal';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { formatVisitDate, monthKey, visitLabel, visitStatusLabel, visitSummary } from '@/lib/visit-labels';
import { LAUNCH } from '@/lib/constants';
import type { Visit } from '@/types/domain';

export const metadata: Metadata = { title: 'Your visits', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function VisitsPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await requireProfile();
  const { p } = await searchParams;
  const properties = await getVisibleProperties();
  const property = pickProperty(properties, p);

  if (!property) return <NoPropertyYet />;

  const supabase = await createClient();
  const { data } = await supabase
    .from('visits')
    .select('*')
    .eq('property_id', property.id)
    .neq('status', 'skipped')
    .order('completed_at', { ascending: false, nullsFirst: true })
    .order('scheduled_for', { ascending: false });

  const visits = (data ?? []) as Visit[];
  const photosByVisit = await getPhotosForVisits(visits.map((v) => v.id));

  // Group by the month the work happened in (or is booked for).
  const groups = new Map<string, Visit[]>();
  for (const visit of visits) {
    const key = monthKey(visit.completed_at ?? visit.scheduled_for);
    const list = groups.get(key) ?? [];
    list.push(visit);
    groups.set(key, list);
  }

  return (
    <div>
      <h1 className="text-3xl">Your visits</h1>
      <p className="mt-2 text-lg text-slate">{property.address}</p>

      <div className="mt-6">
        <PropertySelector properties={properties} selectedId={property.id} basePath="/portal/visits" />
      </div>

      {visits.length === 0 ? (
        <div className="rounded-card border-2 border-amber bg-amber-lt p-8">
          <h2 className="text-2xl">Nothing here yet — and that’s fine.</h2>
          <p className="mt-3 text-lg">
            Your first visit hasn’t happened yet. From spring through fall we run on a published schedule; in the
            winter we come automatically whenever {LAUNCH.snowTriggerCm} cm falls. Either way you don’t have to call
            us.
          </p>
          <p className="mt-3 text-lg">The moment we’ve been, a photo lands on your phone and the visit shows up here.</p>
          <p className="mt-4 text-xl">
            Questions in the meantime? <PhoneLink />
          </p>
        </div>
      ) : null}

      {[...groups.entries()].map(([month, monthVisits]) => (
        <section key={month} className="mt-8">
          <h2 className="border-b border-line pb-2 font-sans text-xl font-bold text-navy">{month}</h2>
          <ul className="mt-4 space-y-4">
            {monthVisits.map((visit) => {
              const photos = photosByVisit.get(visit.id) ?? [];
              const done = visit.status === 'done';
              return (
                <li key={visit.id}>
                  <Link
                    href={`/portal/visits/${visit.id}`}
                    className="block rounded-card border border-line bg-white p-5 hover:border-navy"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-sans text-lg font-bold text-navy">{visitLabel(visit.visit_type)}</span>
                      <span className="text-slate">
                        {done ? formatVisitDate(visit.completed_at) : `${visitStatusLabel(visit.status)} · ${formatVisitDate(visit.scheduled_for)}`}
                      </span>
                    </div>

                    <p className="mt-2">{visit.client_visible_note || visitSummary(visit.visit_type)}</p>

                    {photos.length > 0 ? (
                      <>
                        <ul className="mt-4 flex gap-2 overflow-x-auto">
                          {photos.slice(0, 4).map((photo) =>
                            photo.thumbUrl ? (
                              <li key={photo.id}>
                                {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, expires in an hour */}
                                <img
                                  src={photo.thumbUrl}
                                  alt={photoAlt(photo, visitLabel(visit.visit_type), formatVisitDate(visit.completed_at))}
                                  className="h-24 w-32 rounded-card object-cover"
                                  loading="lazy"
                                />
                              </li>
                            ) : null,
                          )}
                        </ul>
                        <p className="mt-2 font-sans text-slate">
                          {photos.length} photo{photos.length === 1 ? '' : 's'}
                        </p>
                      </>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
