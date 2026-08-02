-- ===========================================================================
-- cancel_requests — "cancel anytime" has to be real.
--
-- The portal button writes a row here and staff see it on the admin home. No
-- retention flow, no confirmation maze, no hidden fees. A phone call does the
-- same thing; this is just the version that works at 11pm.
-- ===========================================================================

create table public.cancel_requests (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  reason text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index cancel_requests_status_idx on public.cancel_requests (status, created_at desc);
create index cancel_requests_membership_idx on public.cancel_requests (membership_id);

alter table public.cancel_requests enable row level security;

create policy "staff manage cancel requests" on public.cancel_requests
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "client reads own cancel requests" on public.cancel_requests
  for select to authenticated using (profile_id = public.my_profile_id());

create policy "client raises cancel request" on public.cancel_requests
  for insert to authenticated
  with check (profile_id = public.my_profile_id() and public.owns_property(property_id));

revoke all on public.cancel_requests from anon;
