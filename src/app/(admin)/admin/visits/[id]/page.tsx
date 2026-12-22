import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getVisitPhotos, photoAlt } from '@/lib/photos';
import { PhotoUploader } from '@/components/admin/PhotoUploader';
import { VisitFlowControls } from '@/components/admin/VisitFlowControls';
import { Button } from '@/components/ui/Button';
import { formatVisitDate, formatVisitTime, visitLabel, visitStatusLabel } from '@/lib/visit-labels';
import { startVisit, resendVisitReport } from '@/lib/actions/visits';
import { deleteVisitPhoto } from '@/lib/actions/photos';
import { ADMIN_FEATURES } from '@/lib/constants';
import type { VisitType } from '@/types/domain';

export const metadata: Metadata = { title: 'Visit', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Chips per visit type — the sentences the GM would type anyway. */
const QUICK_NOTES: Partial<Record<VisitType, string[]>> = {
  snow: ['Driveway + ridge cleared.', 'Walk and steps salted.', 'Stacked snow on the west side.'],
  eavestrough: ['Eavestroughs cleaned, before/after.', 'Downspouts flushed.'],
  leaf_cleanup: ['Full leaf cleanup, front and back.', 'Beds edged, everything hauled away.'],
  mow: ['Lawn cut, trimmed and blown clean.'],
  fertilize: ['Fertilizer and overseed put down.'],
  cottage_check: ['All clear inside and out.', 'Heat holding, sump dry, no leaks.', 'No storm damage.'],
};

export default async function AdminVisitPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;

  const supabase = await createClient();
  const { data: visit } = await supabase.from('visits').select('*').eq('id', id).maybeSingle();
  if (!visit) notFound();

  const [{ data: property }, photos, { data: notifications }] = await Promise.all([
    supabase.from('properties').select('*').eq('id', visit.property_id).maybeSingle(),
    getVisitPhotos(visit.id),
    supabase
      .from('notifications')
      .select('*')
      .eq('visit_id', visit.id)
      .order('created_at', { ascending: false }),
  ]);

  const done = visit.status === 'done';
  const chips = QUICK_NOTES[visit.visit_type as VisitType] ?? ['Everything as expected.'];

  return (
    <div className="max-w-3xl">
      <p>
        <Link href="/admin/visits" className="font-sans font-bold underline underline-offset-4">
          ← All visits
        </Link>
      </p>
      <h1 className="mt-3 text-3xl">{visitLabel(visit.visit_type)}</h1>
      <p className="mt-2 text-lg">{property?.address}</p>
      <p className="text-slate">
        {visitStatusLabel(visit.status)} ·{' '}
        {visit.completed_at
          ? `finished ${formatVisitDate(visit.completed_at)} at ${formatVisitTime(visit.completed_at)}`
          : formatVisitDate(visit.scheduled_for)}
      </p>

      {property?.service_notes || property?.driveway_notes || property?.access_notes ? (
        <section className="mt-5 rounded-card bg-amber-lt p-5">
          <h2 className="font-sans text-lg font-bold text-navy">Notes for this property</h2>
          {property.service_notes ? <p className="mt-2 whitespace-pre-line">{property.service_notes}</p> : null}
          {property.driveway_notes ? <p className="mt-2">{property.driveway_notes}</p> : null}
          {property.access_notes ? <p className="mt-2">{property.access_notes}</p> : null}
        </section>
      ) : null}

      {ADMIN_FEATURES.dispatch && (visit.status === 'scheduled' || visit.status === 'dispatched') ? (
        <form action={startVisit} className="mt-6">
          <input type="hidden" name="visitId" value={visit.id} />
          <Button type="submit" size="lg" variant="navy" fullWidth>
            Start
          </Button>
        </form>
      ) : null}

      <div className="mt-6">
        <PhotoUploader visitId={visit.id} />
      </div>

      {photos.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-2xl">Photos on this visit ({photos.length})</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo) => (
              <li key={photo.id} className="rounded-card border border-line bg-white p-2">
                {photo.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed URL, expires in an hour
                  <img
                    src={photo.thumbUrl}
                    alt={photoAlt(photo, visitLabel(visit.visit_type), formatVisitDate(visit.completed_at))}
                    className="h-32 w-full rounded-card object-cover"
                    loading="lazy"
                  />
                ) : null}
                <p className="mt-1 font-sans text-[15px] uppercase text-slate">{photo.kind}</p>
                <form action={deleteVisitPhoto}>
                  <input type="hidden" name="photoId" value={photo.id} />
                  <button type="submit" className="mt-1 font-sans text-[15px] text-[#8a1f1f] underline">
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8">
        <VisitFlowControls
          visitId={visit.id}
          defaultNote={visit.client_visible_note ?? ''}
          quickNotes={chips}
          done={done}
        />
      </section>

      {/* Report log — "did Mrs. K get it?" answered here. */}
      <section className="mt-8 rounded-card border border-line bg-white p-5">
        <h2 className="text-2xl">Reports sent</h2>
        {notifications && notifications.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {notifications.map((n) => (
              <li key={n.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  {n.recipient ?? 'no address'} · {n.channel}
                </span>
                <span className="font-sans font-bold text-navy">
                  {n.status === 'sent' ? 'sent ✓' : n.status === 'dry_run' ? 'dry run' : n.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-slate">Nothing sent yet.</p>
        )}

        {done && photos.length > 0 ? (
          <form action={resendVisitReport} className="mt-4">
            <input type="hidden" name="visitId" value={visit.id} />
            <Button type="submit" variant="ghost">
              Send the report again
            </Button>
          </form>
        ) : null}
      </section>
    </div>
  );
}
