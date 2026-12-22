import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { NewDispatchForm } from '@/components/admin/NewDispatchForm';
import { ADMIN_FEATURES, LAUNCH } from '@/lib/constants';

export const metadata: Metadata = { title: 'Dispatch', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function DispatchPage() {
  await requireStaff();
  if (!ADMIN_FEATURES.dispatch) redirect('/admin');
  const supabase = await createClient();

  const { data: events } = await supabase
    .from('dispatch_events')
    .select('*')
    .order('event_date', { ascending: false })
    .limit(30);

  const { data: counts } = await supabase.from('visits').select('dispatch_event_id, status').not('dispatch_event_id', 'is', null);

  const progress = new Map<string, { done: number; total: number }>();
  for (const visit of counts ?? []) {
    if (!visit.dispatch_event_id) continue;
    const current = progress.get(visit.dispatch_event_id) ?? { done: 0, total: 0 };
    current.total += 1;
    if (visit.status === 'done' || visit.status === 'skipped') current.done += 1;
    progress.set(visit.dispatch_event_id, current);
  }

  const today = new Date().toISOString().slice(0, 10);
  const open = (events ?? []).filter((e) => e.status !== 'done');

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl">Dispatch</h1>

      {open.length > 0 ? (
        <section className="mt-6 rounded-card border-4 border-amber bg-white p-6">
          <h2 className="text-2xl">Running now</h2>
          <ul className="mt-4 space-y-3">
            {open.map((event) => {
              const p = progress.get(event.id) ?? { done: 0, total: 0 };
              return (
                <li key={event.id}>
                  <Link
                    href={`/admin/dispatch/${event.id}`}
                    className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 rounded-card border-2 border-navy bg-white p-5"
                  >
                    <span>
                      <span className="block font-sans text-lg font-bold text-navy">{event.event_date}</span>
                      <span className="text-slate">{event.trigger_note ?? 'Snow route'}</span>
                    </span>
                    <span className="font-sans text-2xl font-bold text-navy">
                      {p.done} of {p.total}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">New dispatch</h2>
        <p className="mt-1 text-slate">
          {LAUNCH.snowTriggerCm} cm and we go. Every active home member gets a snow visit, in route order.
        </p>
        <div className="mt-4">
          <NewDispatchForm today={today} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl">Past storms</h2>
        <ul className="mt-3 space-y-2">
          {(events ?? [])
            .filter((e) => e.status === 'done')
            .map((event) => {
              const p = progress.get(event.id) ?? { done: 0, total: 0 };
              return (
                <li key={event.id}>
                  <Link
                    href={`/admin/dispatch/${event.id}`}
                    className="flex flex-wrap justify-between gap-2 rounded-card border border-line bg-white p-4 hover:border-navy"
                  >
                    <span>
                      {event.event_date} · {event.trigger_note ?? 'Snow route'}
                    </span>
                    <span className="text-slate">
                      {p.done} of {p.total} cleared
                    </span>
                  </Link>
                </li>
              );
            })}
          {(events ?? []).filter((e) => e.status === 'done').length === 0 ? (
            <li className="text-slate">No completed storms yet.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
