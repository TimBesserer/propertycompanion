import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { ADMIN_FEATURES } from '@/lib/constants';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/Button';
import { closeDispatch } from '@/lib/actions/dispatch';
import { visitStatusLabel } from '@/lib/visit-labels';

export const metadata: Metadata = { title: 'Route', robots: { index: false } };
export const dynamic = 'force-dynamic';

/**
 * The route screen. One card per stop, in plow order, sized for a gloved thumb:
 * address, the driveway note that matters at 6am, a big Navigate button, and a
 * link straight into the truck flow.
 */
export default async function DispatchRoutePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  if (!ADMIN_FEATURES.dispatch) redirect('/admin');
  const { id } = await params;

  const supabase = await createClient();
  const { data: event } = await supabase.from('dispatch_events').select('*').eq('id', id).maybeSingle();
  if (!event) notFound();

  const { data: visits } = await supabase
    .from('visits')
    .select('*')
    .eq('dispatch_event_id', event.id);

  const propertyIds = (visits ?? []).map((v) => v.property_id);
  const { data: properties } = propertyIds.length
    ? await supabase.from('properties').select('*').in('id', propertyIds)
    : { data: [] };

  const propertyById = new Map((properties ?? []).map((p) => [p.id, p]));

  // Route order decides the sequence; anything unnumbered goes to the back.
  const stops = (visits ?? []).slice().sort((a, b) => {
    const orderA = propertyById.get(a.property_id)?.route_order ?? 999;
    const orderB = propertyById.get(b.property_id)?.route_order ?? 999;
    return orderA - orderB;
  });

  const finished = stops.filter((v) => v.status === 'done' || v.status === 'skipped').length;
  const allDone = stops.length > 0 && finished === stops.length;

  return (
    <div className="max-w-3xl">
      <p>
        <Link href="/admin/dispatch" className="font-sans font-bold underline underline-offset-4">
          ← Dispatch
        </Link>
      </p>

      <header className="mt-3 rounded-card border-4 border-amber bg-white p-5">
        <h1 className="text-3xl">{event.trigger_note ?? 'Snow route'}</h1>
        <p className="mt-1 text-slate">{event.event_date}</p>
        <p className="mt-3 font-sans text-3xl font-bold text-navy">
          {finished} of {stops.length} cleared
        </p>
        {allDone && event.status !== 'done' ? (
          <form action={closeDispatch} className="mt-4">
            <input type="hidden" name="eventId" value={event.id} />
            <Button type="submit" size="lg" fullWidth>
              Close the storm
            </Button>
          </form>
        ) : null}
        {event.status === 'done' ? <p className="mt-3 font-sans font-bold text-navy">Closed.</p> : null}
      </header>

      <ol className="mt-6 space-y-4">
        {stops.map((visit, index) => {
          const property = propertyById.get(visit.property_id);
          const settled = visit.status === 'done' || visit.status === 'skipped';
          const maps = property ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(property.address)}` : null;

          return (
            <li
              key={visit.id}
              className={`rounded-card border-2 p-5 ${settled ? 'border-line bg-[#f4f6f7]' : 'border-navy bg-white'}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-sans text-xl font-bold text-navy">
                  {index + 1}. {property?.address ?? 'Unknown property'}
                </p>
                <span className="font-sans font-bold text-slate">{visitStatusLabel(visit.status)}</span>
              </div>

              {property?.driveway_notes ? <p className="mt-2">{property.driveway_notes}</p> : null}
              {property?.access_notes ? <p className="mt-1 text-slate">{property.access_notes}</p> : null}

              <div className="mt-4 flex flex-wrap gap-3">
                {maps ? (
                  <a
                    href={maps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[60px] items-center rounded-card bg-navy px-6 font-sans text-lg font-bold text-white"
                  >
                    Navigate
                  </a>
                ) : null}
                <Link
                  href={`/admin/visits/${visit.id}`}
                  className="inline-flex min-h-[60px] items-center rounded-card bg-amber-deep px-6 font-sans text-lg font-bold text-white"
                >
                  {settled ? 'Open' : 'Run this stop'}
                </Link>
              </div>

              {visit.status === 'skipped' && visit.skip_reason ? (
                <p className="mt-3 rounded-card bg-white p-3 text-[#8a1f1f]">
                  Skipped: {visit.skip_reason} — somebody needs to ring them.
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>

      {stops.length === 0 ? (
        <p className="mt-6 rounded-card border border-line bg-white p-5">
          No stops on this event. That usually means no active home memberships when it was created.
        </p>
      ) : null}
    </div>
  );
}
