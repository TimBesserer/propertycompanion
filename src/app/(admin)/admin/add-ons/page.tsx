import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { ADMIN_FEATURES } from '@/lib/constants';
import { createClient } from '@/lib/supabase/server';
import { AddOnForm } from '@/components/admin/AddOnForm';
import { InvoiceAddOnButton } from '@/components/admin/InvoiceAddOnButton';
import { Button } from '@/components/ui/Button';
import { setAddOnStatus } from '@/lib/actions/addons';
import { formatCents } from '@/lib/money';
import type { AddOnStatus } from '@/types/domain';

export const metadata: Metadata = { title: 'Add-ons', robots: { index: false } };
export const dynamic = 'force-dynamic';

const NEXT_STATUS: Partial<Record<AddOnStatus, AddOnStatus>> = {
  requested: 'scheduled',
  scheduled: 'done',
};

/** Playbook capacity: more than this in a week and we're squeezing the route. */
const WEEKLY_HANDYMAN_HOURS = 5;
const WEEKLY_JUNK_RUNS = 2;

export default async function AddOnsPage() {
  await requireStaff();
  if (!ADMIN_FEATURES.addOns) redirect('/admin');
  const supabase = await createClient();

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const [{ data: jobs }, { data: properties }] = await Promise.all([
    supabase.from('add_on_jobs').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('properties').select('id, address').order('address'),
  ]);

  const addressById = new Map((properties ?? []).map((p) => [p.id, p.address]));

  const thisWeek = (jobs ?? []).filter((job) => new Date(job.created_at) >= weekAgo);
  const handymanHours = thisWeek
    .filter((j) => j.job_type === 'handyman')
    .reduce((sum, j) => sum + Number(j.hours ?? 0), 0);
  const junkRuns = thisWeek.filter((j) => j.job_type === 'junk').length;

  const overHandyman = handymanHours > WEEKLY_HANDYMAN_HOURS;
  const overJunk = junkRuns > WEEKLY_JUNK_RUNS;

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl">Add-on jobs</h1>
      <p className="mt-2 text-slate">
        Member-only work. It bills on their next monthly invoice — never as a separate charge.
      </p>

      {overHandyman || overJunk ? (
        <p className="mt-5 rounded-card border-2 border-amber bg-amber-lt p-5 font-sans text-lg font-bold text-navy">
          Careful with the week: {handymanHours} handyman hour{handymanHours === 1 ? '' : 's'} and {junkRuns} junk run
          {junkRuns === 1 ? '' : 's'} booked in the last seven days. The playbook says {WEEKLY_HANDYMAN_HOURS} hours and{' '}
          {WEEKLY_JUNK_RUNS} runs before the core route starts to suffer.
        </p>
      ) : null}

      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Log a job</h2>
        <div className="mt-4">
          <AddOnForm properties={properties ?? []} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl">Jobs</h2>
        <ul className="mt-4 space-y-3">
          {(jobs ?? []).map((job) => {
            const status = job.status as AddOnStatus;
            const next = NEXT_STATUS[status];
            return (
              <li key={job.id} className="rounded-card border border-line bg-white p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-sans text-lg font-bold text-navy">
                    {addressById.get(job.property_id) ?? 'Unknown property'}
                  </p>
                  <p className="font-sans font-bold text-navy">{formatCents(job.amount_cents)} + HST</p>
                </div>
                <p className="mt-1">{job.description || job.job_type}</p>
                <p className="text-slate">
                  {job.job_type}
                  {job.hours ? ` · ${job.hours} hr` : ''} · {status}
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                  {next ? (
                    <form action={setAddOnStatus}>
                      <input type="hidden" name="jobId" value={job.id} />
                      <input type="hidden" name="status" value={next} />
                      <Button type="submit" variant="ghost">
                        Mark {next}
                      </Button>
                    </form>
                  ) : null}

                  {status === 'done' ? <InvoiceAddOnButton jobId={job.id} /> : null}
                </div>
              </li>
            );
          })}
          {(jobs ?? []).length === 0 ? (
            <li className="rounded-card border border-line bg-white p-5 text-slate">Nothing logged yet.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
