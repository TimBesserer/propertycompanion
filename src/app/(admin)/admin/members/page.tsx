import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { formatMonthly } from '@/lib/money';
import { ADMIN_FEATURES, getTier, type TierId } from '@/lib/constants';
import { ConvertLeadForm } from '@/components/admin/ConvertLeadForm';
import { AREA_LABELS, type Area, type MembershipStatus } from '@/types/domain';

export const metadata: Metadata = { title: 'Members', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS_STYLES: Record<MembershipStatus, string> = {
  pending: 'bg-amber-deep text-white',
  active: 'bg-[#1f6b3f] text-white',
  paused: 'bg-line text-ink',
  cancelled: 'bg-line text-slate',
};

export default async function AdminMembersPage() {
  await requireStaff();
  const supabase = await createClient();

  const [{ data: properties }, { data: memberships }, { data: profiles }] = await Promise.all([
    supabase.from('properties').select('*').order('route_order', { ascending: true, nullsFirst: false }),
    supabase.from('memberships').select('*'),
    supabase.from('profiles').select('*').eq('role', 'client'),
  ]);

  const membershipByProperty = new Map((memberships ?? []).map((m) => [m.property_id, m]));
  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

  return (
    <div>
      <h1 className="text-3xl">Members</h1>
      <p className="mt-2 text-slate">
        {(properties ?? []).length} propert{(properties ?? []).length === 1 ? 'y' : 'ies'} on the books. Listed in route
        order.
      </p>

      <details className="mt-6 rounded-card border-2 border-navy bg-white p-5">
        <summary className="cursor-pointer font-sans text-xl font-bold text-navy">Add a client</summary>
        <p className="mt-3 text-slate">
          For someone who signed up in person or by phone. Requests from the website show up under Leads instead.
        </p>
        <div className="mt-4">
          <ConvertLeadForm
            defaults={{ fullName: '', phone: '', email: '', address: '', area: 'soo', tier: 'cottage_watch' }}
          />
        </div>
      </details>

      <ul className="mt-6 space-y-3">
        {(properties ?? []).map((property) => {
          const membership = membershipByProperty.get(property.id);
          const owner = profileById.get(property.owner_id);
          const tier = membership ? getTier(membership.tier as TierId) : null;
          const status = (membership?.status ?? 'pending') as MembershipStatus;

          return (
            <li key={property.id}>
              <Link
                href={`/admin/members/${property.id}`}
                className="block rounded-card border border-line bg-white p-5 hover:border-navy"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="font-sans text-xl font-bold text-navy">
                      {property.route_order ? `${property.route_order}. ` : ''}
                      {property.address}
                    </p>
                    <p className="text-slate">
                      {owner?.full_name ?? 'No owner on file'} · {AREA_LABELS[property.area as Area]} ·{' '}
                      {property.type === 'cottage' ? 'Cottage' : 'Home'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`rounded-full px-3 py-1 font-sans text-[15px] font-bold uppercase ${STATUS_STYLES[status]}`}
                    >
                      {status}
                    </span>
                    {tier && membership ? (
                      <p className="mt-1 font-sans font-bold text-navy">
                        {tier.name} · {formatMonthly(membership.monthly_price_cents)}
                      </p>
                    ) : (
                      <p className="mt-1 text-slate">No membership</p>
                    )}
                    {ADMIN_FEATURES.billing ? (
                      <p className="text-slate">
                        {membership?.billing_method === 'card'
                          ? 'Card'
                          : membership?.billing_method === 'etransfer'
                            ? 'E-transfer'
                            : 'No billing set up'}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {(properties ?? []).length === 0 ? (
        <p className="mt-6 rounded-card border border-line bg-white p-6">
          Nobody yet. Add a client above, or convert a request from{' '}
          <Link href="/admin/leads" className="underline">
            the leads queue
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
