import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getVisitPhotos, photoAlt } from '@/lib/photos';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { formatVisitDate, formatVisitTime, visitLabel, visitSummary } from '@/lib/visit-labels';

export const metadata: Metadata = { title: 'Visit', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function VisitDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const { id } = await params;

  const supabase = await createClient();
  // RLS decides this: a family member linked to another property gets nothing
  // back here, and therefore never reaches the signed-URL step below.
  const { data: visit } = await supabase.from('visits').select('*').eq('id', id).maybeSingle();
  if (!visit) notFound();

  const { data: property } = await supabase
    .from('properties')
    .select('address')
    .eq('id', visit.property_id)
    .maybeSingle();

  const photos = await getVisitPhotos(visit.id);
  const dateLabel = formatVisitDate(visit.completed_at ?? visit.scheduled_for);

  return (
    <div>
      <p>
        <Link href="/portal/visits" className="font-sans font-bold underline underline-offset-4">
          ← All visits
        </Link>
      </p>

      <h1 className="mt-4 text-3xl">{visitLabel(visit.visit_type)}</h1>
      <p className="mt-2 text-lg text-slate">
        {property?.address}
        {visit.completed_at ? ` · finished ${formatVisitTime(visit.completed_at)}` : ''}
      </p>
      <p className="mt-1 text-lg">{dateLabel}</p>

      <p className="mt-5 text-lg">{visit.client_visible_note || visitSummary(visit.visit_type)}</p>

      {photos.length === 0 ? (
        <p className="mt-8 rounded-card border border-line bg-white p-6">
          No photos on this visit. If you were expecting some, call us and we’ll find out what happened —{' '}
          <PhoneLink />.
        </p>
      ) : (
        <ul className="mt-8 space-y-8">
          {photos.map((photo) =>
            photo.url ? (
              <li key={photo.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, expires in an hour */}
                <img
                  src={photo.url}
                  alt={photoAlt(photo, visitLabel(visit.visit_type), dateLabel)}
                  className="w-full rounded-card"
                  loading="lazy"
                />
                {photo.caption ? <p className="mt-2 text-slate">{photo.caption}</p> : null}
              </li>
            ) : null,
          )}
        </ul>
      )}
    </div>
  );
}
