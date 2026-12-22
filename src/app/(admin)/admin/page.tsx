import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getLaunchGates } from '@/lib/gates';
import { ButtonLink, Button } from '@/components/ui/Button';
import { formatVisitDate, visitLabel } from '@/lib/visit-labels';
import { resolveCancelRequest } from '@/lib/actions/schedule';
import { formatCents } from '@/lib/money';
import { cn } from '@/lib/cn';
import { ADMIN_FEATURES } from '@/lib/constants';

export const metadata: Metadata = { title: 'Today', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  const profile = await requireStaff();
  const supabase = await createClient();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const [
    { data: activeEvents },
    { data: todayVisits },
    { count: newLeads },
    { data: cancelRequests },
    { data: failedInvoices },
    { data: properties },
    gates,
  ] = await Promise.all([
    supabase.from('dispatch_events').select('*').neq('status', 'done').order('event_date', { ascending: false }),
    supabase
      .from('visits')
      .select('*')
      .gte('scheduled_for', todayStart.toISOString())
      .lt('scheduled_for', todayEnd.toISOString())
      .order('scheduled_for', { ascending: true }),
    supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('cancel_requests').select('*').eq('status', 'open').order('created_at', { ascending: false }),
    supabase.from('invoices').select('*').eq('status', 'sent').eq('method', 'card'),
    supabase.from('properties').select('id, address, route_order'),
    ADMIN_FEATURES.launchGates ? getLaunchGates() : Promise.resolve([]),
  ]);

  const addressById = new Map((properties ?? []).map((p) => [p.id, p.address]));
  const event = activeEvents?.[0] ?? null;

  const { data: eventVisits } = event
    ? await supabase.from('visits').select('id, status').eq('dispatch_event_id', event.id)
    : { data: null };

  const cleared = (eventVisits ?? []).filter((v) => v.status === 'done' || v.status === 'skipped').length;
  const total = (eventVisits ?? []).length;

  return (
    <div>
      <h1 className="text-3xl">
        Morning{profile.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}.
      </h1>

      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/admin/visits" size="lg">
          Add a visit
        </ButtonLink>
        <ButtonLink href="/admin/members" size="lg" variant="ghost">
          Add a client
        </ButtonLink>
      </div>

      {/* The storm, if there is one */}
      {!ADMIN_FEATURES.dispatch ? null : event ? (
        <section className="mt-6 rounded-card border-4 border-amber bg-white p-6">
          <h2 className="text-2xl">Storm route in progress</h2>
          <p className="mt-1 text-lg">{event.trigger_note ?? 'Snow route'}</p>
          <p className="mt-3 font-sans text-3xl font-bold text-navy">
            {cleared} of {total} cleared
          </p>
          <div className="mt-4">
            <ButtonLink href={`/admin/dispatch/${event.id}`} size="lg">
              Open the route
            </ButtonLink>
          </div>
        </section>
      ) : (
        <section className="mt-6 rounded-card border border-line bg-white p-6">
          <h2 className="text-2xl">No storm running</h2>
          <p className="mt-2">When it comes down, start the route and every home member gets a visit.</p>
          <div className="mt-4">
            <ButtonLink href="/admin/dispatch" variant="navy">
              Start a dispatch
            </ButtonLink>
          </div>
        </section>
      )}

      {/* Needs a person */}
      <div className={cn('mt-6 grid gap-4', ADMIN_FEATURES.billing ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        <Link href="/admin/leads" className="rounded-card border-2 border-line bg-white p-5 hover:border-navy">
          <p className="font-sans text-[16px] uppercase tracking-wide text-slate">New leads</p>
          <p className="mt-1 font-sans text-3xl font-bold text-navy">{newLeads ?? 0}</p>
          <p className="text-slate">Call them back today.</p>
        </Link>
        <div className="rounded-card border-2 border-line bg-white p-5">
          <p className="font-sans text-[16px] uppercase tracking-wide text-slate">Clients</p>
          <p className="mt-1 font-sans text-3xl font-bold text-navy">{(properties ?? []).length}</p>
          <p className="text-slate">Properties on the books.</p>
        </div>
        {(cancelRequests?.length ?? 0) === 0 ? null : (
        <div className="rounded-card border-2 border-line bg-white p-5">
          <p className="font-sans text-[16px] uppercase tracking-wide text-slate">Cancel requests</p>
          <p className="mt-1 font-sans text-3xl font-bold text-navy">{cancelRequests?.length ?? 0}</p>
          <p className="text-slate">A phone call, not an email.</p>
        </div>
        )}
        {ADMIN_FEATURES.billing ? (
        <Link href="/admin/billing" className="rounded-card border-2 border-line bg-white p-5 hover:border-navy">
          <p className="font-sans text-[16px] uppercase tracking-wide text-slate">Card payments owing</p>
          <p className="mt-1 font-sans text-3xl font-bold text-navy">{failedInvoices?.length ?? 0}</p>
          <p className="text-slate">
            {formatCents((failedInvoices ?? []).reduce((sum, i) => sum + i.total_cents, 0))} outstanding.
          </p>
        </Link>
        ) : null}
      </div>

      {/* Cancel requests in detail — these get a call */}
      {cancelRequests && cancelRequests.length > 0 ? (
        <section className="mt-6 rounded-card border-2 border-[#8a1f1f] bg-white p-6">
          <h2 className="text-2xl">Somebody asked to stop</h2>
          <ul className="mt-4 space-y-4">
            {cancelRequests.map((request) => (
              <li key={request.id} className="border-t border-line pt-4 first:border-0 first:pt-0">
                <p className="font-sans text-lg font-bold text-navy">
                  {addressById.get(request.property_id) ?? 'Unknown property'}
                </p>
                {request.reason ? <p className="mt-1">“{request.reason}”</p> : <p className="mt-1 text-slate">No reason given.</p>}
                <form action={resolveCancelRequest} className="mt-3">
                  <input type="hidden" name="requestId" value={request.id} />
                  <Button type="submit" variant="ghost">
                    I’ve called them
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Today */}
      <section className="mt-8">
        <h2 className="text-2xl">Today’s visits</h2>
        {todayVisits && todayVisits.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {todayVisits.map((visit) => (
              <li key={visit.id}>
                <Link
                  href={`/admin/visits/${visit.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-white p-5 hover:border-navy"
                >
                  <span className="font-sans text-lg font-bold text-navy">
                    {addressById.get(visit.property_id) ?? 'Unknown property'}
                  </span>
                  <span className="text-slate">
                    {visitLabel(visit.visit_type)} · {visit.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-card border border-line bg-white p-5">
            Nothing booked for today. {formatVisitDate(new Date().toISOString())}
          </p>
        )}
      </section>

      {/* Launch gates */}
      {ADMIN_FEATURES.launchGates ? (
      <section className="mt-10">
        <h2 className="text-2xl">Launch gates</h2>
        <p className="mt-1 text-slate">The six numbers the kitchen-table review actually turns on.</p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gates.map((gate) => (
            <li
              key={gate.label}
              className={cn(
                'rounded-card border-2 bg-white p-5',
                gate.tone === 'green' && 'border-[#1f6b3f]',
                gate.tone === 'amber' && 'border-amber bg-amber-lt',
                gate.tone === 'red' && 'border-[#8a1f1f]',
              )}
            >
              <p className="font-sans text-[16px] uppercase tracking-wide text-slate">{gate.label}</p>
              <p className="mt-1 font-sans text-3xl font-bold text-navy">{gate.value}</p>
              <p className="text-slate">Target: {gate.target}</p>
              {gate.hint ? <p className="mt-2 font-sans font-bold text-navy">{gate.hint}</p> : null}
            </li>
          ))}
        </ul>
      </section>
      ) : null}
    </div>
  );
}
