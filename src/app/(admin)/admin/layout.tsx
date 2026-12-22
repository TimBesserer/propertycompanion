import Link from 'next/link';
import { BrandIcon } from '@/components/ui/BrandMark';
import { AdminNav } from '@/components/admin/AdminNav';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/(marketing)/login/actions';
import { ADMIN_FEATURES } from '@/lib/constants';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Staff only, checked server-side. Non-staff land on /portal.
  const profile = await requireStaff();

  const supabase = await createClient();
  const { count: newLeads } = await supabase
    .from('leads')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'new');

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="bg-navy text-white">
        <div className="container-pc flex items-center justify-between gap-3 py-3">
          <Link href="/admin" className="flex items-center gap-3">
            <BrandIcon className="h-9 w-9 text-white" />
            <span className="font-sans text-[19px] font-bold text-white">Staff</span>
          </Link>
          <form action={signOut}>
            <button type="submit" className="min-h-[46px] font-sans text-[17px] text-white underline underline-offset-4">
              Sign out {profile.full_name ? `(${profile.full_name.split(' ')[0]})` : ''}
            </button>
          </form>
        </div>
        <AdminNav
          items={[
            { href: '/admin', label: 'Today' },
            { href: '/admin/visits', label: 'Visits' },
            { href: '/admin/members', label: 'Clients' },
            { href: '/admin/leads', label: 'Leads', badge: newLeads ?? 0 },
            ...(ADMIN_FEATURES.dispatch ? [{ href: '/admin/dispatch', label: 'Dispatch' }] : []),
            ...(ADMIN_FEATURES.billing ? [{ href: '/admin/billing', label: 'Billing' }] : []),
            ...(ADMIN_FEATURES.addOns ? [{ href: '/admin/add-ons', label: 'Add-ons' }] : []),
            ...(ADMIN_FEATURES.campaigns ? [{ href: '/admin/campaigns', label: 'Campaigns' }] : []),
          ]}
        />
      </header>

      <main id="main" className="container-pc flex-1 py-8">
        {children}
      </main>

      <footer className="border-t border-line py-6">
        <div className="container-pc text-slate">
          Something wrong on the road? <PhoneLink />
        </div>
      </footer>
    </div>
  );
}
