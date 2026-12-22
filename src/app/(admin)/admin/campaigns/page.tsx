import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { ADMIN_FEATURES } from '@/lib/constants';
import { createClient } from '@/lib/supabase/server';
import { getCampaignCandidates } from '@/lib/notifications/campaigns';
import { CAMPAIGNS, type CampaignId } from '@/lib/notifications/messages';
import { channelsFor } from '@/lib/notifications/recipients';
import { CampaignPanel, type CandidateView } from '@/components/admin/CampaignPanel';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { saveCampaignSettings } from '@/lib/actions/campaigns';
import { getSettings } from '@/lib/settings';
import { smsDryRun, smsConfigured } from '@/lib/sms/send';

export const metadata: Metadata = { title: 'Campaigns', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ log?: string }> }) {
  await requireStaff();
  if (!ADMIN_FEATURES.campaigns) redirect('/admin');
  const { log } = await searchParams;
  const supabase = await createClient();

  const ids: CampaignId[] = ['review', 'referral', 'conversion'];
  const [candidateSets, settings, { data: notifications }, { data: profiles }, { data: inbound }] = await Promise.all([
    Promise.all(ids.map((id) => getCampaignCandidates(id))),
    getSettings(),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('profiles').select('id, full_name'),
    supabase.from('inbound_messages').select('*').order('created_at', { ascending: false }).limit(30),
  ]);

  const nameById = new Map((profiles ?? []).map((p) => [p.id, p.full_name ?? '—']));

  const views: Record<CampaignId, CandidateView[]> = {
    review: [],
    referral: [],
    conversion: [],
  };

  ids.forEach((id, index) => {
    views[id] = candidateSets[index].map((candidate) => ({
      profileId: candidate.profile.id,
      name: candidate.profile.full_name ?? candidate.profile.email ?? 'Unnamed',
      address: candidate.address,
      completedVisits: candidate.completedVisits,
      eligible: candidate.eligible,
      alreadySent: candidate.alreadySent,
      reason: candidate.reason,
      channel: channelsFor(candidate.profile)[0] ?? 'no channel',
    }));
  });

  const filtered = log ? (notifications ?? []).filter((n) => n.channel === log || n.status === log) : notifications ?? [];

  return (
    <div>
      <h1 className="text-3xl">Campaigns</h1>

      <p
        className={
          smsDryRun()
            ? 'mt-4 rounded-card border-2 border-amber bg-amber-lt p-5 font-sans text-lg font-bold text-navy'
            : 'mt-4 rounded-card border-2 border-[#1f6b3f] bg-white p-5 font-sans text-lg font-bold text-navy'
        }
      >
        {smsDryRun()
          ? 'SMS is in dry-run mode — messages are logged, not sent. Set SMS_DRY_RUN=false in production once the 705 number is A2P registered.'
          : smsConfigured()
            ? 'SMS is live. Messages will actually be delivered.'
            : 'SMS is live but Twilio credentials are missing — sends will be logged as dry runs.'}
      </p>

      {/* Settings the campaigns depend on */}
      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Review settings</h2>
        <form action={saveCampaignSettings} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="google_review_url" hint="Needed before the November review ask will send.">
              Google review link
            </Label>
            <Input
              id="google_review_url"
              name="google_review_url"
              defaultValue={String(settings.google_review_url ?? '')}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="google_review_count" hint="Counted by hand; feeds the launch gates.">
              Reviews so far
            </Label>
            <Input
              id="google_review_count"
              name="google_review_count"
              type="number"
              min={0}
              defaultValue={Number(settings.google_review_count ?? 0)}
              className="mt-1"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="ghost">
              Save
            </Button>
          </div>
        </form>
      </section>

      <div className="mt-8 space-y-6">
        {ids.map((id) => (
          <CampaignPanel
            key={id}
            campaignId={id}
            name={CAMPAIGNS[id].name}
            blurb={CAMPAIGNS[id].blurb}
            candidates={views[id]}
          />
        ))}
      </div>

      {/* Replies */}
      <section className="mt-10">
        <h2 className="text-2xl">Replies</h2>
        <p className="mt-1 text-slate">Every inbound text. A person answers these — nothing is auto-replied to.</p>
        <ul className="mt-4 space-y-2">
          {(inbound ?? []).map((message) => (
            <li key={message.id} className="rounded-card border border-line bg-white p-4">
              <p className="font-sans font-bold text-navy">
                {message.profile_id ? nameById.get(message.profile_id) : message.from_number}
              </p>
              <p className="mt-1">{message.body}</p>
              <p className="text-slate">{new Date(message.created_at).toLocaleString('en-CA')}</p>
            </li>
          ))}
          {(inbound ?? []).length === 0 ? <li className="text-slate">No replies yet.</li> : null}
        </ul>
      </section>

      {/* The log — "did Mrs. K get her text?" */}
      <section className="mt-10">
        <h2 className="text-2xl">Notification log</h2>
        <nav aria-label="Filter log" className="mt-2 flex flex-wrap gap-2">
          {[
            { value: '', label: 'Everything' },
            { value: 'sms', label: 'SMS' },
            { value: 'email', label: 'Email' },
            { value: 'sent', label: 'Sent' },
            { value: 'failed', label: 'Failed' },
            { value: 'skipped', label: 'Skipped' },
            { value: 'dry_run', label: 'Dry run' },
          ].map((filter) => (
            <a
              key={filter.label}
              href={filter.value ? `/admin/campaigns?log=${filter.value}` : '/admin/campaigns'}
              className="inline-flex min-h-[46px] items-center rounded-card border-2 border-line px-4 font-sans font-bold text-navy hover:border-navy"
            >
              {filter.label}
            </a>
          ))}
        </nav>

        <ul className="mt-4 space-y-2">
          {filtered.map((entry) => (
            <li key={entry.id} className="flex flex-wrap justify-between gap-2 rounded-card border border-line bg-white p-4">
              <span>
                <span className="font-sans font-bold text-navy">
                  {entry.profile_id ? nameById.get(entry.profile_id) : 'Unknown'}
                </span>{' '}
                · {entry.kind} · {entry.channel}
              </span>
              <span className="text-slate">
                {entry.status === 'sent' ? 'sent ✓' : entry.status}
                {entry.error ? ` — ${entry.error}` : ''}
              </span>
            </li>
          ))}
          {filtered.length === 0 ? <li className="text-slate">Nothing logged.</li> : null}
        </ul>
      </section>
    </div>
  );
}
