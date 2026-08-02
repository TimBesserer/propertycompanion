import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getVisibleProperties, pickProperty, isFamily } from '@/lib/portal';
import { PropertySelector } from '@/components/portal/PropertySelector';
import { NoPropertyYet } from '@/components/portal/EmptyPortal';
import { InviteFamilyForm } from '@/components/portal/InviteFamilyForm';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { Button } from '@/components/ui/Button';
import { revokeFamilyLink } from '../actions';
import type { FamilyLinkStatus } from '@/types/domain';

export const metadata: Metadata = { title: 'Family sharing', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS_COPY: Record<FamilyLinkStatus, string> = {
  invited: 'Invited — waiting for them to sign in',
  active: 'Seeing your visit reports',
  revoked: 'Turned off',
};

export default async function FamilyPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const profile = await requireProfile();

  // A family member manages nothing — not in the nav, not by URL.
  if (isFamily(profile)) notFound();

  const { p } = await searchParams;
  const properties = await getVisibleProperties();
  const property = pickProperty(properties, p);
  if (!property) return <NoPropertyYet />;

  const supabase = await createClient();
  const { data: links } = await supabase
    .from('family_links')
    .select('*')
    .eq('property_id', property.id)
    .order('created_at', { ascending: true });

  const active = (links ?? []).filter((l) => l.status !== 'revoked');
  const revoked = (links ?? []).filter((l) => l.status === 'revoked');

  return (
    <div>
      <h1 className="text-3xl">Share with your family</h1>
      <p className="mt-2 text-lg text-slate">{property.address}</p>

      <div className="mt-6">
        <PropertySelector properties={properties} selectedId={property.id} basePath="/portal/family" />
      </div>

      <section className="rounded-card border border-line bg-white p-6">
        <p className="text-lg">
          Add a son, a daughter, a neighbour — anyone you’d like to see that we’ve been. They’ll see the photo after
          every visit. <strong>They never see your billing.</strong>
        </p>
        <p className="mt-3">
          They sign in with their own email, and you can turn it off again any time with one button.
        </p>
      </section>

      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Who can see your visits</h2>
        {active.length === 0 ? (
          <p className="mt-3">Nobody yet — it’s just you.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {active.map((link) => (
              <li key={link.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-sans text-lg font-bold text-navy">{link.invited_name || link.invite_email}</p>
                  <p className="text-slate">
                    {link.invited_name ? `${link.invite_email} · ` : ''}
                    {STATUS_COPY[link.status as FamilyLinkStatus]}
                  </p>
                </div>
                {/* Confirms once, plainly — no maze. */}
                <details>
                  <summary className="inline-flex min-h-[52px] cursor-pointer list-none items-center rounded-card border-2 border-[#8a1f1f] px-5 font-sans font-bold text-[#8a1f1f]">
                    Turn off
                  </summary>
                  <form action={revokeFamilyLink} className="mt-3 rounded-card bg-amber-lt p-4">
                    <input type="hidden" name="linkId" value={link.id} />
                    <p>
                      {link.invited_name || link.invite_email} will stop seeing your visits straight away. You can invite
                      them again whenever you like.
                    </p>
                    <div className="mt-3">
                      <Button type="submit" variant="danger">
                        Yes, turn it off
                      </Button>
                    </div>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Invite someone</h2>
        <div className="mt-4">
          <InviteFamilyForm propertyId={property.id} />
        </div>
      </section>

      {revoked.length > 0 ? (
        <section className="mt-6 rounded-card border border-line bg-white p-6">
          <h2 className="text-2xl">Turned off</h2>
          <ul className="mt-3 space-y-2 text-slate">
            {revoked.map((link) => (
              <li key={link.id}>{link.invited_name || link.invite_email}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-8 text-lg">
        Rather we set this up for you? Call us and read out their email — <PhoneLink />.
      </p>
    </div>
  );
}
