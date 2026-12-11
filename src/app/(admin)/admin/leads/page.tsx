import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getSetting } from '@/lib/settings';
import { serviceLabel, type ServiceValue } from '@/lib/schemas/lead-options';
import { LAUNCH, TIERS } from '@/lib/constants';
import { AREA_LABELS, type Area, type LeadStatus } from '@/types/domain';
import { ConvertLeadForm } from '@/components/admin/ConvertLeadForm';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { setLeadNotes, setLeadStatus, setWaitlistMode } from './actions';

export const metadata: Metadata = { title: 'Leads', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: 'bg-amber-deep text-white',
  contacted: 'bg-navy text-white',
  quoted: 'bg-amber-lt text-navy border border-amber',
  won: 'bg-[#1f6b3f] text-white',
  lost: 'bg-line text-ink',
};

const STATUSES: LeadStatus[] = ['new', 'contacted', 'quoted', 'won', 'lost'];

function guessTier(serviceInterest: string | null): (typeof TIERS)[number]['id'] {
  const raw = (serviceInterest ?? '').replace('waitlist:', '');
  if (raw === 'seasons_plus') return 'seasons_plus';
  // Property Watch is the `cottage_watch` tier under its customer-facing name.
  if (raw === 'cottage_watch' || raw === 'property_watch' || raw === 'both') return 'cottage_watch';
  return 'seasons';
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-CA', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Toronto',
  }).format(new Date(iso));
}

export default async function AdminLeadsPage() {
  await requireStaff();
  const supabase = await createClient();

  const [{ data: leads }, { data: memberships }, waitlist] = await Promise.all([
    supabase.from('leads').select('*').order('created_at', { ascending: false }),
    supabase.from('memberships').select('id, status'),
    getSetting<boolean>('waitlist_mode'),
  ]);

  const rows = leads ?? [];
  const newCount = rows.filter((l) => l.status === 'new').length;
  const wonCount = rows.filter((l) => l.status === 'won').length;
  const liveMembers = (memberships ?? []).filter((m) => m.status === 'active' || m.status === 'pending').length;
  // "Full" is the truck's 5-cm storm window (32 driveways), not the founding
  // cohort — past the founding 25 we keep selling at the regular price.
  const routeFull = liveMembers >= LAUNCH.routeCapHomes;
  const foundingGone = liveMembers >= LAUNCH.foundingCap;

  return (
    <div>
      <h1 className="text-3xl">Leads</h1>

      {/* Cap and route status */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <Stat label="New, needs a call" value={String(newCount)} tone={newCount > 0 ? 'amber' : 'plain'} />
        <Stat label="Won" value={String(wonCount)} />
        <Stat
          label="Members on the route"
          value={`${liveMembers} of ${LAUNCH.routeCapHomes}`}
          tone={routeFull ? 'red' : 'plain'}
        />
      </div>

      {routeFull ? (
        <p className="mt-5 rounded-card border-2 border-[#8a1f1f] bg-white p-5 font-sans text-lg font-bold text-[#8a1f1f]">
          Route is full — {LAUNCH.routeCapHomes} driveways is the truck’s 5 cm storm window. Start the waitlist, or make
          the tractor call.
        </p>
      ) : foundingGone ? (
        <p className="mt-5 rounded-card border-2 border-amber bg-amber-lt p-5 font-sans text-lg font-bold text-navy">
          All {LAUNCH.foundingCap} founding rates are taken — quote new leads at the regular price.
        </p>
      ) : null}

      {/* Waitlist toggle */}
      <form action={setWaitlistMode} className="mt-5 rounded-card border border-line bg-white p-5">
        <input type="hidden" name="enabled" value={waitlist ? 'false' : 'true'} />
        <p className="font-sans text-lg font-bold text-navy">
          Waitlist mode: {waitlist ? 'ON — /reserve collects the waitlist' : 'OFF — /reserve sells founding spots'}
        </p>
        <p className="mt-1 text-slate">
          Flipping this changes the heading, the button and the confirmation copy on /reserve immediately. Leads still
          arrive; they’re tagged as waitlist.
        </p>
        <div className="mt-4">
          <Button type="submit" variant={waitlist ? 'ghost' : 'navy'}>
            {waitlist ? 'Turn waitlist mode off' : 'Turn waitlist mode on'}
          </Button>
        </div>
      </form>

      {/* The queue */}
      <ul className="mt-8 space-y-4">
        {rows.length === 0 ? (
          <li className="rounded-card border border-line bg-white p-6">
            Nothing yet. The first one usually comes in the day the flyers land.
          </li>
        ) : null}

        {rows.map((lead) => {
          const status = lead.status as LeadStatus;
          return (
            <li key={lead.id} id={`lead-${lead.id}`}>
              <details className="rounded-card border border-line bg-white" open={status === 'new'}>
                <summary className="cursor-pointer list-none p-5">
                  <span className="flex flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 font-sans text-[15px] font-bold uppercase ${STATUS_STYLES[status]}`}
                    >
                      {status}
                    </span>
                    <span className="font-sans text-xl font-bold text-navy">{lead.name}</span>
                    <span className="text-slate">{serviceLabel(lead.service_interest)}</span>
                  </span>
                  <span className="mt-1 block text-slate">
                    {lead.address ?? 'No address given'} · {formatDate(lead.created_at)}
                  </span>
                </summary>

                <div className="border-t border-line p-5">
                  {/* One-tap contact — this page gets used standing in a driveway. */}
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex min-h-[52px] items-center rounded-card bg-amber-deep px-5 font-sans font-bold text-white"
                    >
                      Call {lead.phone}
                    </a>
                    <a
                      href={`sms:${lead.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex min-h-[52px] items-center rounded-card border-2 border-navy px-5 font-sans font-bold text-navy"
                    >
                      Text
                    </a>
                    {lead.email ? (
                      <a
                        href={`mailto:${lead.email}`}
                        className="inline-flex min-h-[52px] items-center rounded-card border-2 border-navy px-5 font-sans font-bold text-navy"
                      >
                        Email
                      </a>
                    ) : null}
                  </div>

                  <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                    <Detail label="Property">
                      {lead.address ?? '—'}
                      {lead.area ? ` (${AREA_LABELS[lead.area as Area]})` : ''}
                    </Detail>
                    <Detail label="Wants">{serviceLabel(lead.service_interest)}</Detail>
                    <Detail label="Email">{lead.email ?? 'None on file'}</Detail>
                    <Detail label="Heard about us">{lead.heard_from ?? '—'}</Detail>
                  </dl>

                  {/* Status */}
                  <div className="mt-6">
                    <p className="font-sans text-lg font-bold text-navy">Status</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {STATUSES.map((s) => (
                        <form key={s} action={setLeadStatus}>
                          <input type="hidden" name="leadId" value={lead.id} />
                          <input type="hidden" name="status" value={s} />
                          <Button type="submit" variant={s === status ? 'navy' : 'ghost'} className="capitalize">
                            {s}
                          </Button>
                        </form>
                      ))}
                    </div>
                  </div>

                  {/* Notes */}
                  <form action={setLeadNotes} className="mt-6">
                    <input type="hidden" name="leadId" value={lead.id} />
                    <label htmlFor={`notes-${lead.id}`} className="font-sans text-lg font-bold text-navy">
                      Notes
                    </label>
                    <Textarea id={`notes-${lead.id}`} name="notes" defaultValue={lead.notes ?? ''} className="mt-2" />
                    <div className="mt-3">
                      <Button type="submit" variant="ghost">
                        Save notes
                      </Button>
                    </div>
                  </form>

                  {/* Convert */}
                  {lead.converted_property_id ? (
                    <p className="mt-6 rounded-card bg-amber-lt p-4 font-sans font-bold text-navy">
                      Converted — this lead is a member.
                    </p>
                  ) : (
                    <details className="mt-6 rounded-card border-2 border-amber">
                      <summary className="cursor-pointer p-4 font-sans text-lg font-bold text-navy">
                        Won — make them a member
                      </summary>
                      <div className="border-t border-line p-4">
                        <ConvertLeadForm
                          defaults={{
                            leadId: lead.id,
                            fullName: lead.name,
                            phone: lead.phone,
                            email: lead.email ?? '',
                            address: lead.address ?? '',
                            area: (lead.area as Area | null) ?? 'soo',
                            tier: guessTier(lead.service_interest as ServiceValue | null),
                          }}
                        />
                      </div>
                    </details>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Stat({ label, value, tone = 'plain' }: { label: string; value: string; tone?: 'plain' | 'amber' | 'red' }) {
  const toneClass =
    tone === 'amber' ? 'border-amber bg-amber-lt' : tone === 'red' ? 'border-[#8a1f1f] bg-white' : 'border-line bg-white';
  return (
    <div className={`rounded-card border-2 p-5 ${toneClass}`}>
      <p className="font-sans text-[16px] uppercase tracking-wide text-slate">{label}</p>
      <p className="mt-1 font-sans text-3xl font-bold text-navy">{value}</p>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-sans text-[16px] uppercase tracking-wide text-slate">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
