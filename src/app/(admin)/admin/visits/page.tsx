import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Label, FieldError } from '@/components/ui/Label';
import { addVisit } from '@/lib/actions/schedule';
import { formatVisitDate, visitLabel, visitStatusLabel, VISIT_JOB_OPTIONS } from '@/lib/visit-labels';

export const metadata: Metadata = { title: 'Visits', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Today's date in Sault Ste. Marie, as the yyyy-mm-dd a date input wants. */
function todayInToronto(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
}

/**
 * The work log. One form to add a visit, then every visit newest first: who,
 * when, what was done, the note and how many photos went with it.
 */
export default async function AdminVisitsPage({
  searchParams,
}: {
  searchParams: Promise<{ property?: string; error?: string }>;
}) {
  await requireStaff();
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: visits }, { data: properties }, { data: profiles }] = await Promise.all([
    supabase.from('visits').select('*').order('scheduled_for', { ascending: false, nullsFirst: false }).limit(200),
    supabase.from('properties').select('id, address, owner_id').order('address', { ascending: true }),
    supabase.from('profiles').select('id, full_name'),
  ]);

  const visitIds = (visits ?? []).map((v) => v.id);
  const { data: photos } = visitIds.length
    ? await supabase.from('visit_photos').select('visit_id').in('visit_id', visitIds)
    : { data: [] as { visit_id: string }[] };

  const photoCount = new Map<string, number>();
  for (const photo of photos ?? []) photoCount.set(photo.visit_id, (photoCount.get(photo.visit_id) ?? 0) + 1);

  const nameById = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));
  const propertyById = new Map((properties ?? []).map((p) => [p.id, p]));
  const clientLabel = (propertyId: string) => {
    const property = propertyById.get(propertyId);
    if (!property) return { name: 'Unknown client', address: '' };
    return { name: nameById.get(property.owner_id) ?? 'No name on file', address: property.address };
  };

  // Group by day so the log reads like a diary, newest day first.
  const byDay = new Map<string, NonNullable<typeof visits>>();
  for (const visit of visits ?? []) {
    const key = formatVisitDate(visit.scheduled_for) || 'No date';
    const list = byDay.get(key) ?? [];
    list.push(visit);
    byDay.set(key, list);
  }

  const hasClients = (properties ?? []).length > 0;

  return (
    <div>
      <h1 className="text-3xl">Visits</h1>

      <section className="mt-6 rounded-card border-2 border-navy bg-white p-6">
        <h2 className="text-2xl">Add a visit</h2>

        {hasClients ? (
          <form action={addVisit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="property_id">Client</Label>
                <Select
                  id="property_id"
                  name="property_id"
                  required
                  defaultValue={params.property && propertyById.has(params.property) ? params.property : ''}
                  className="mt-1"
                >
                  <option value="" disabled>
                    Choose a client
                  </option>
                  {(properties ?? []).map((property) => (
                    <option key={property.id} value={property.id}>
                      {nameById.get(property.owner_id) ?? 'No name on file'}, {property.address}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="visit_type">Job</Label>
                <Select id="visit_type" name="visit_type" defaultValue="cottage_check" className="mt-1">
                  {VISIT_JOB_OPTIONS.map((job) => (
                    <option key={job.value} value={job.value}>
                      {job.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="visit_date">Date</Label>
                <Input
                  id="visit_date"
                  name="visit_date"
                  type="date"
                  required
                  defaultValue={todayInToronto()}
                  className="mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="note" hint="What was done. You can finish this on the next screen, with the photos.">
                  Notes
                </Label>
                <Textarea id="note" name="note" className="mt-1" />
              </div>
            </div>
            <FieldError>{params.error}</FieldError>
            <Button type="submit" size="lg" fullWidth>
              Save and add photos
            </Button>
          </form>
        ) : (
          <p className="mt-3">
            There are no clients yet.{' '}
            <Link href="/admin/members" className="font-sans font-bold underline underline-offset-4">
              Add a client first
            </Link>
            .
          </p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-2xl">Work log</h2>
        <p className="mt-1 text-slate">Newest first. Tap a visit to add photos or finish it.</p>

        {byDay.size === 0 ? (
          <p className="mt-4 rounded-card border border-line bg-white p-5">Nothing logged yet.</p>
        ) : null}

        {[...byDay.entries()].map(([day, dayVisits]) => (
          <div key={day} className="mt-6">
            <h3 className="border-b border-line pb-2 font-sans text-xl font-bold text-navy">{day}</h3>
            <ul className="mt-3 space-y-2">
              {dayVisits.map((visit) => {
                const client = clientLabel(visit.property_id);
                const note = visit.client_visible_note ?? visit.tech_notes ?? visit.skip_reason;
                const count = photoCount.get(visit.id) ?? 0;
                return (
                  <li key={visit.id}>
                    <Link
                      href={`/admin/visits/${visit.id}`}
                      className="block min-h-[64px] rounded-card border border-line bg-white p-4 hover:border-navy"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-sans text-lg font-bold text-navy">{client.name}</span>
                        <span className="font-sans font-bold text-navy">{visitLabel(visit.visit_type)}</span>
                      </div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-slate">
                        <span>{client.address}</span>
                        <span>
                          {visitStatusLabel(visit.status)} · {count} photo{count === 1 ? '' : 's'}
                        </span>
                      </div>
                      {note ? <p className="mt-2 whitespace-pre-line">{note}</p> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
