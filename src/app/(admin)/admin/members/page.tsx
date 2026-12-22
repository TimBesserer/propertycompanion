import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { ClientForm } from '@/components/admin/ClientForm';
import { formatVisitDateShort, visitLabel } from '@/lib/visit-labels';
import { AREA_LABELS, type Area } from '@/types/domain';

export const metadata: Metadata = { title: 'Clients', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminMembersPage() {
  await requireStaff();
  const supabase = await createClient();

  const [{ data: properties }, { data: profiles }, { data: visits }] = await Promise.all([
    supabase.from('properties').select('*').order('address', { ascending: true }),
    supabase.from('profiles').select('id, full_name, phone'),
    supabase
      .from('visits')
      .select('property_id, visit_type, scheduled_for, status')
      .eq('status', 'done')
      .order('scheduled_for', { ascending: false })
      .limit(500),
  ]);

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

  // Newest finished visit per property: the list is already newest first.
  const lastVisit = new Map<string, { visit_type: string; scheduled_for: string | null }>();
  for (const visit of visits ?? []) {
    if (!lastVisit.has(visit.property_id)) lastVisit.set(visit.property_id, visit);
  }

  const count = (properties ?? []).length;

  return (
    <div>
      <h1 className="text-3xl">Clients</h1>
      <p className="mt-2 text-slate">
        {count} propert{count === 1 ? 'y' : 'ies'} on the books.
      </p>

      <details className="mt-6 rounded-card border-2 border-navy bg-white p-5" open={count === 0}>
        <summary className="cursor-pointer font-sans text-xl font-bold text-navy">Add a client</summary>
        <p className="mt-3 text-slate">
          For someone who signed up in person or by phone. Requests from the website show up under Leads.
        </p>
        <div className="mt-4">
          <ClientForm defaults={{ fullName: '', phone: '', email: '', address: '', area: 'soo' }} />
        </div>
      </details>

      <ul className="mt-6 space-y-3">
        {(properties ?? []).map((property) => {
          const owner = profileById.get(property.owner_id);
          const last = lastVisit.get(property.id);

          return (
            <li key={property.id}>
              <Link
                href={`/admin/members/${property.id}`}
                className="block rounded-card border border-line bg-white p-5 hover:border-navy"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="font-sans text-xl font-bold text-navy">{owner?.full_name ?? 'No name on file'}</p>
                    <p>{property.address}</p>
                    <p className="text-slate">
                      {AREA_LABELS[property.area as Area]} · {property.type === 'cottage' ? 'Cottage' : 'Home'}
                      {owner?.phone ? ` · ${owner.phone}` : ''}
                    </p>
                  </div>
                  <p className="text-right text-slate">
                    {last
                      ? `Last visit ${formatVisitDateShort(last.scheduled_for)} · ${visitLabel(last.visit_type)}`
                      : 'No visits yet'}
                  </p>
                </div>
                {property.service_notes ? (
                  <p className="mt-3 whitespace-pre-line rounded-card bg-amber-lt p-3">{property.service_notes}</p>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
