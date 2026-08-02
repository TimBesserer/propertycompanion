import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { getSetting } from '@/lib/settings';
import { PILOT } from '@/lib/constants';

/**
 * The kitchen-table scoreboard from docs/product-brief.md. Six numbers that
 * decide whether the pilot goes ahead, each with a target and a colour.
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

export async function getPilotGates(): Promise<Gate[]> {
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
      value: `${members} of ${PILOT.memberCap}`,
      target: `${PILOT.memberGate}+ by Dec 15`,
      tone: tone(members >= PILOT.memberGate, members >= PILOT.memberGate - 4),
      hint: members >= PILOT.memberCap ? 'Route is full — start the spring waitlist.' : undefined,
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
      target: '12+ at 4.8',
      tone: tone(reviews >= 12, reviews >= 8),
      hint: 'Counted by hand — update it in settings.',
    },
    {
      label: 'Route capacity',
      value: `${members} of ${PILOT.memberCap}`,
      target: '18–20 driveways per truck',
      tone: tone(members <= PILOT.memberCap, members <= PILOT.memberCap + 2),
    },
  ];
}
