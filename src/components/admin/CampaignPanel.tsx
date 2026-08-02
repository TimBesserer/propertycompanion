'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { runCampaign, type CampaignActionState } from '@/lib/actions/campaigns';
import type { CampaignId } from '@/lib/notifications/messages';

export type CandidateView = {
  profileId: string;
  name: string;
  address: string;
  completedVisits: number;
  eligible: boolean;
  alreadySent: boolean;
  reason?: string;
  channel: string;
};

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="navy" disabled={pending}>
      {pending ? 'Sending…' : label}
    </Button>
  );
}

/**
 * Per-member checkboxes, defaulted **off**. A campaign is a decision about
 * specific people, not a blast.
 */
export function CampaignPanel({
  campaignId,
  name,
  blurb,
  candidates,
}: {
  campaignId: CampaignId;
  name: string;
  blurb: string;
  candidates: CandidateView[];
}) {
  const [state, formAction] = useActionState<CampaignActionState, FormData>(runCampaign, { ok: false });

  const sendable = candidates.filter((c) => c.eligible && !c.alreadySent);

  return (
    <section className="rounded-card border border-line bg-white p-6">
      <h2 className="text-2xl">{name}</h2>
      <p className="mt-1 text-slate">{blurb}</p>

      <form action={formAction} className="mt-4">
        <input type="hidden" name="campaignId" value={campaignId} />

        <ul className="space-y-2">
          {candidates.map((candidate) => (
            <li key={candidate.profileId} className="rounded-card border border-line p-4">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="profileIds"
                  value={candidate.profileId}
                  disabled={!candidate.eligible || candidate.alreadySent}
                  className="mt-1 h-6 w-6"
                />
                <span>
                  <span className="block font-sans text-lg font-bold text-navy">{candidate.name}</span>
                  <span className="block text-slate">
                    {candidate.address} · {candidate.completedVisits} completed visit
                    {candidate.completedVisits === 1 ? '' : 's'} · by {candidate.channel}
                  </span>
                  {candidate.alreadySent ? (
                    <span className="mt-1 block font-sans font-bold text-navy">Already had this one.</span>
                  ) : candidate.reason ? (
                    <span className="mt-1 block text-[#8a1f1f]">{candidate.reason}</span>
                  ) : null}
                </span>
              </label>
            </li>
          ))}
          {candidates.length === 0 ? <li className="text-slate">No active members yet.</li> : null}
        </ul>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Submit label={`Send to the ticked members`} />
          <span className="text-slate">
            {sendable.length} eligible and not yet sent, of {candidates.length}.
          </span>
        </div>

        {state.message ? (
          <p
            className={state.ok ? 'mt-3 font-sans font-bold text-navy' : 'mt-3 font-sans font-bold text-[#8a1f1f]'}
            role={state.ok ? 'status' : 'alert'}
          >
            {state.message}
          </p>
        ) : null}
      </form>
    </section>
  );
}
