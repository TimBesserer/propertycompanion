import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { getSetting } from '@/lib/settings';
import { LAUNCH } from '@/lib/constants';

/**
 * The kitchen-table scoreboard from docs/product-brief.md. Six numbers that
 * decide whether the business goes on past the launch year, each with a target
 * and a colour. Rebaselined 2026-08-09 for the April 2027 – March 2028 launch
 * year: demand gate 30+ members by 15 Dec 2027, reviews 20+ by 31 Mar 2028.
 */
export type GateTone = 'green' | 'amber' | 'red';

export type Gate = {
  label: string;
  value: string;
  target: string;
  tone: GateTone;
  hint?: string;
};

function tone(ok: boolean, close: boolean): GateTone {
  return ok ? 'green' : close ? 'amber' : 'red';
}

export async function getLaunchGates(): Promise<Gate[]> {
  const db = createAdminClient();

  const [{ data: memberships }, { data: visits }, { data: cancels }, reviewCount] = await Promise.all([
    db.from('memberships').select('id, tier, status'),
    db.from('visits').select('id, status'),
    db.from('cancel_requests').select('id'),
    getSetting<number>('google_review_count'),
  ]);

  const live = (memberships ?? []).filter((m) => m.status === 'active' || m.status === 'pending');
  const members = live.length;
  const plus = live.filter((m) => m.tier === 'seasons_plus').length;
  const attach = members > 0 ? Math.round((plus / members) * 100) : 0;
  const missed = (visits ?? []).filter((v) => v.status === 'skipped').length;
  const cancellations = (cancels ?? []).length;
  const reviews = Number(reviewCount ?? 0);

  return [
    {
      label: 'Members',
      value: `${members} of ${LAUNCH.routeCapHomes}`,
      target: `${LAUNCH.memberGate}+ by Dec 15, 2027`,
      tone: tone(members >= LAUNCH.memberGate, members >= LAUNCH.memberGate - 4),
      hint:
        members >= LAUNCH.foundingCap
          ? `Founding rates are gone — number ${LAUNCH.foundingCap + 1} onward joins at the regular price.`
          : undefined,
    },
    {
      label: 'Seasons+ attach',
      value: `${attach}%`,
      target: '40%+',
      tone: tone(attach >= 40, attach >= 30),
    },
    {
      label: 'Missed visits',
      value: String(missed),
      target: 'zero',
      tone: tone(missed === 0, missed <= 1),
      hint: missed > 0 ? 'Every skipped visit needs a phone call.' : undefined,
    },
    {
      label: 'Cancellations',
      value: String(cancellations),
      target: '2 or fewer',
      tone: tone(cancellations <= 2, cancellations <= 3),
    },
    {
      label: 'Google reviews',
      value: String(reviews),
      target: '20+ by Mar 31, 2028',
      tone: tone(reviews >= 20, reviews >= 14),
      hint: 'Counted by hand — update it in settings.',
    },
    {
      label: 'Route capacity',
      value: `${members} of ${LAUNCH.routeCapHomes}`,
      target: `${LAUNCH.routeCapHomes} driveways per truck at 5 cm`,
      tone: tone(members <= LAUNCH.routeCapHomes, members <= LAUNCH.routeCapHomes + 2),
      hint:
        members >= LAUNCH.routeCapHomes
          ? 'At the storm-window limit — this is the tractor decision, not a waitlist.'
          : undefined,
    },
  ];
}
