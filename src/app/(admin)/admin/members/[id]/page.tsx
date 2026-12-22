import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { AttachBilling } from '@/components/admin/AttachBilling';
import { SizeBandForm } from '@/components/admin/SizeBandForm';
import { updateMembership, updatePropertyNotes } from '@/lib/actions/schedule';
import { setRouteOrder } from '@/lib/actions/dispatch';
import { resendSetupLink } from '@/lib/actions/billing';
import { formatCents, formatCentsShort, formatMonthly } from '@/lib/money';
import { formatVisitDate, visitLabel, visitStatusLabel } from '@/lib/visit-labels';
import { ADMIN_FEATURES, getSizeBand, TIERS, type SizeBandId } from '@/lib/constants';
import { AREA_LABELS, type Area } from '@/types/domain';

export const metadata: Metadata = { title: 'Client', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminMemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;

  const supabase = await createClient();
  const { data: property } = await supabase.from('properties').select('*').eq('id', id).maybeSingle();
  if (!property) notFound();

  const [{ data: owner }, { data: memberships }, { data: visits }, { data: invoices }, { data: links }, { data: addOns }] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', property.owner_id).maybeSingle(),
      supabase.from('memberships').select('*').eq('property_id', property.id),
      supabase
        .from('visits')
        .select('*')
        .eq('property_id', property.id)
        .order('scheduled_for', { ascending: false })
        .limit(20),
      supabase.from('invoices').select('*').eq('property_id', property.id).order('created_at', { ascending: false }),
      supabase.from('family_links').select('*').eq('property_id', property.id),
      supabase.from('add_on_jobs').select('*').eq('property_id', property.id).order('created_at', { ascending: false }),
    ]);

  const membership = memberships?.[0] ?? null;
  const band = getSizeBand((property.size_band ?? 'standard') as SizeBandId);
  const phoneDigits = owner?.phone?.replace(/[^\d+]/g, '') ?? '';

  return (
    <div className="max-w-3xl">
      <p>
        <Link href="/admin/members" className="font-sans font-bold underline underline-offset-4">
          ← All clients
        </Link>
      </p>

      <h1 className="mt-3 text-3xl">{property.address}</h1>
      <p className="mt-1 text-slate">
        {AREA_LABELS[property.area as Area]} · {property.type === 'cottage' ? 'Cottage' : 'Home'}
      </p>

      {/* Contact — one tap, standing in the driveway */}
      <section className="mt-6 rounded-card border border-line bg-white p-5">
        <h2 className="text-2xl">{owner?.full_name ?? 'No owner on file'}</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {phoneDigits ? (
            <>
              <a
                href={`tel:${phoneDigits}`}
                className="inline-flex min-h-[52px] items-center rounded-card bg-amber-deep px-5 font-sans font-bold text-white"
              >
                Call {owner?.phone}
              </a>
              <a
                href={`sms:${phoneDigits}`}
                className="inline-flex min-h-[52px] items-center rounded-card border-2 border-navy px-5 font-sans font-bold text-navy"
              >
                Text
              </a>
            </>
          ) : (
            <p className="text-slate">No phone number on file.</p>
          )}
          {owner?.email ? (
            <a
              href={`mailto:${owner.email}`}
              className="inline-flex min-h-[52px] items-center rounded-card border-2 border-navy px-5 font-sans font-bold text-navy"
            >
              {owner.email}
            </a>
          ) : (
            <span className="inline-flex min-h-[52px] items-center text-slate">No email — phone-only client</span>
          )}
        </div>
      </section>

      <div className="mt-6">
        <ButtonLink href={`/admin/visits?property=${property.id}`} size="lg" fullWidth>
          Add a visit for this client
        </ButtonLink>
      </div>

      {/* Route order */}
      {ADMIN_FEATURES.routeOrder ? (
      <section className="mt-6 rounded-card border border-line bg-white p-5">
        <h2 className="text-2xl">Route order</h2>
        <p className="mt-1 text-slate">The plow sequence. Lower numbers get cleared first.</p>
        <form action={setRouteOrder} className="mt-3 flex flex-wrap items-end gap-3">
          <input type="hidden" name="propertyId" value={property.id} />
          <div>
            <Label htmlFor="route_order">Position</Label>
            <Input
              id="route_order"
              name="route_order"
              type="number"
              inputMode="numeric"
              min={1}
              defaultValue={property.route_order ?? ''}
              className="mt-1 w-32"
            />
          </div>
          <Button type="submit" variant="ghost">
            Save
          </Button>
        </form>
      </section>
      ) : null}

      {/* Notes */}
      <section className="mt-6 rounded-card border border-line bg-white p-5">
        <h2 className="text-2xl">Notes</h2>
        <form action={updatePropertyNotes} className="mt-3 space-y-4">
          <input type="hidden" name="propertyId" value={property.id} />
          <div>
            <Label
              htmlFor="service_notes"
              hint="The arrangement, in your own words. For example: weekly visit starting Jan 5, or every two weeks."
            >
              Service notes
            </Label>
            <Textarea id="service_notes" name="service_notes" defaultValue={property.service_notes ?? ''} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="driveway_notes">Driveway</Label>
            <Textarea id="driveway_notes" name="driveway_notes" defaultValue={property.driveway_notes ?? ''} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="lawn_notes">Lawn</Label>
            <Textarea id="lawn_notes" name="lawn_notes" defaultValue={property.lawn_notes ?? ''} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="access_notes">Access — gates, dogs, lockbox</Label>
            <Textarea id="access_notes" name="access_notes" defaultValue={property.access_notes ?? ''} className="mt-1" />
          </div>
          <Button type="submit" variant="ghost">
            Save notes
          </Button>
        </form>

        {ADMIN_FEATURES.memberships ? (
        <div className="mt-6 border-t border-line pt-5">
          <p className="font-sans text-lg">
            Size band: <strong className="text-navy">{band.label}</strong>
            {band.adderCents > 0 ? ` · +${formatCentsShort(band.adderCents)}/mo in the price` : ' · no adder'}
          </p>
          <div className="mt-3">
            <SizeBandForm propertyId={property.id} current={band.id} />
          </div>
        </div>
        ) : null}
      </section>

      {/* Membership */}
      {ADMIN_FEATURES.memberships ? (
      <section className="mt-6 rounded-card border border-line bg-white p-5">
        <h2 className="text-2xl">Membership</h2>
        {membership ? (
          <>
            <form action={updateMembership} className="mt-3 grid gap-4 sm:grid-cols-3">
              <input type="hidden" name="membershipId" value={membership.id} />
              <div>
                <Label htmlFor="tier">Tier</Label>
                <Select id="tier" name="tier" defaultValue={membership.tier} className="mt-1">
                  {TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="monthly_price_dollars" hint="Before HST.">
                  Monthly
                </Label>
                <Input
                  id="monthly_price_dollars"
                  name="monthly_price_dollars"
                  type="number"
                  step={1}
                  min={1}
                  defaultValue={membership.monthly_price_cents / 100}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue={membership.status} className="mt-1">
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="cancelled">Cancelled</option>
                </Select>
              </div>
              <div className="sm:col-span-3">
                <Button type="submit" variant="ghost">
                  Save membership
                </Button>
              </div>
            </form>

            <p className="mt-4 text-slate">
              {membership.is_founding ? 'Founding member — this rate is honoured for year one of full service. ' : ''}
              Currently {formatMonthly(membership.monthly_price_cents)}.
            </p>

            {ADMIN_FEATURES.billing ? (
            <div className="mt-5 border-t border-line pt-5">
              <h3 className="text-xl">Billing</h3>
              <div className="mt-3">
                <AttachBilling membershipId={membership.id} current={membership.billing_method} />
              </div>
              {membership.stripe_customer_id ? (
                <form action={resendSetupLink} className="mt-4">
                  <input type="hidden" name="membershipId" value={membership.id} />
                  <Button type="submit" variant="ghost">
                    Email the card-setup link again
                  </Button>
                </form>
              ) : null}
            </div>
            ) : null}
          </>
        ) : (
          <p className="mt-3">No membership on this property yet.</p>
        )}
      </section>
      ) : null}

      {/* Family */}
      <section className="mt-6 rounded-card border border-line bg-white p-5">
        <h2 className="text-2xl">Family sharing</h2>
        {links && links.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {links.map((link) => (
              <li key={link.id} className="flex flex-wrap justify-between gap-2">
                <span>{link.invited_name || link.invite_email}</span>
                <span className="font-sans font-bold text-navy">{link.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-slate">Nobody linked. The client adds them from their own portal.</p>
        )}
      </section>

      {/* Visits */}
      <section className="mt-6">
        <h2 className="text-2xl">Recent visits</h2>
        <ul className="mt-3 space-y-2">
          {(visits ?? []).map((visit) => (
            <li key={visit.id}>
              <Link
                href={`/admin/visits/${visit.id}`}
                className="flex flex-wrap justify-between gap-2 rounded-card border border-line bg-white p-4 hover:border-navy"
              >
                <span className="font-sans font-bold text-navy">{visitLabel(visit.visit_type)}</span>
                <span className="text-slate">
                  {visitStatusLabel(visit.status)} · {formatVisitDate(visit.completed_at ?? visit.scheduled_for)}
                </span>
              </Link>
            </li>
          ))}
          {(visits ?? []).length === 0 ? <li className="text-slate">No visits yet.</li> : null}
        </ul>
      </section>

      {/* Invoices */}
      {ADMIN_FEATURES.billing ? (
      <section className="mt-6">
        <h2 className="text-2xl">Invoices</h2>
        <ul className="mt-3 space-y-2">
          {(invoices ?? []).map((invoice) => (
            <li key={invoice.id} className="flex flex-wrap justify-between gap-2 rounded-card border border-line bg-white p-4">
              <span>{invoice.period_label}</span>
              <span>
                {formatCents(invoice.total_cents)} · <strong className="font-sans text-navy">{invoice.status}</strong>
              </span>
            </li>
          ))}
          {(invoices ?? []).length === 0 ? <li className="text-slate">Nothing invoiced yet.</li> : null}
        </ul>
      </section>
      ) : null}

      {/* Add-ons */}
      {ADMIN_FEATURES.addOns ? (
      <section className="mt-6">
        <h2 className="text-2xl">Add-on jobs</h2>
        <ul className="mt-3 space-y-2">
          {(addOns ?? []).map((job) => (
            <li key={job.id} className="flex flex-wrap justify-between gap-2 rounded-card border border-line bg-white p-4">
              <span>{job.description || job.job_type}</span>
              <span>
                {formatCents(job.amount_cents)} · <strong className="font-sans text-navy">{job.status}</strong>
              </span>
            </li>
          ))}
          {(addOns ?? []).length === 0 ? (
            <li className="text-slate">
              None.{' '}
              <Link href="/admin/add-ons" className="underline">
                Log one
              </Link>
              .
            </li>
          ) : null}
        </ul>
      </section>
      ) : null}
    </div>
  );
}
