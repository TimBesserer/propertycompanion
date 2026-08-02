import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { BulkVisitForm } from '@/components/admin/BulkVisitForm';
import { formatVisitDate, visitLabel, visitStatusLabel, monthKey } from '@/lib/visit-labels';

export const metadata: Metadata = { title: 'Visits', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminVisitsPage() {
  await requireStaff();
  const supabase = await createClient();

  const from = new Date();
  from.setDate(from.getDate() - 7);

  const [{ data: visits }, { data: properties }] = await Promise.all([
    supabase
      .from('visits')
      .select('*')
      .gte('scheduled_for', from.toISOString())
      .order('scheduled_for', { ascending: true })
      .limit(300),
    supabase.from('properties').select('id, address, route_order'),
  ]);

  const addressById = new Map((properties ?? []).map((p) => [p.id, p.address]));

  // Group by day so the schedule reads like a diary.
  const byDay = new Map<string, typeof visits>();
  for (const visit of visits ?? []) {
    const key = formatVisitDate(visit.scheduled_for);
    const list = byDay.get(key) ?? [];
    list.push(visit);
    byDay.set(key, list);
  }

  return (
    <div>
      <h1 className="text-3xl">Visits</h1>

      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Book a round of work</h2>
        <p className="mt-1 text-slate">
          One visit per property. Storms go through{' '}
          <Link href="/admin/dispatch" className="underline">
            Dispatch
          </Link>{' '}
          instead.
        </p>
        <div className="mt-4">
          <BulkVisitForm />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl">Schedule</h2>
        <p className="mt-1 text-slate">From a week ago onwards. Tap a visit to run it.</p>

        {byDay.size === 0 ? (
          <p className="mt-4 rounded-card border border-line bg-white p-5">Nothing booked.</p>
        ) : null}

        {[...byDay.entries()].map(([day, dayVisits]) => (
          <div key={day} className="mt-6">
            <h3 className="border-b border-line pb-2 font-sans text-xl font-bold text-navy">
              {day}
              <span className="ml-2 font-normal text-slate">{monthKey((dayVisits ?? [])[0]?.scheduled_for)}</span>
            </h3>
            <ul className="mt-3 space-y-2">
              {(dayVisits ?? []).map((visit) => (
                <li key={visit.id}>
                  <Link
                    href={`/admin/visits/${visit.id}`}
                    className="flex min-h-[64px] flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-white p-4 hover:border-navy"
                  >
                    <span className="font-sans text-lg font-bold text-navy">
                      {addressById.get(visit.property_id) ?? 'Unknown property'}
                    </span>
                    <span className="text-slate">
                      {visitLabel(visit.visit_type)} · {visitStatusLabel(visit.status)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
