-- ===========================================================================
-- Row Level Security
--
-- Rules of the house:
--   staff   → everything
--   client  → only rows hanging off a property they own
--   family  → visits + photos for properties they have an ACTIVE link to.
--             Never invoices, never memberships, never add-on jobs.
--   anon    → nothing. Not even leads.
--
-- Helpers are SECURITY DEFINER so a policy on profiles can read profiles
-- without recursing through its own policy.
-- ===========================================================================

create or replace function public.my_profile_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select p.id from public.profiles p where p.user_id = auth.uid() limit 1;
$$;

create or replace function public.my_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select p.role from public.profiles p where p.user_id = auth.uid() limit 1;
$$;

create or replace function public.is_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select p.role = 'staff' from public.profiles p where p.user_id = auth.uid() limit 1),
    false
  );
$$;

create or replace function public.owns_property(p_property_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
      from public.properties pr
      join public.profiles pf on pf.id = pr.owner_id
     where pr.id = p_property_id
       and pf.user_id = auth.uid()
  );
$$;

create or replace function public.family_has_property(p_property_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
      from public.family_links fl
      join public.profiles pf on pf.id = fl.family_id
     where fl.property_id = p_property_id
       and fl.status = 'active'
       and pf.user_id = auth.uid()
  );
$$;

-- May the current user see this visit at all (owner or active family link)?
create or replace function public.can_view_visit(p_visit_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
      from public.visits v
     where v.id = p_visit_id
       and (public.owns_property(v.property_id) or public.family_has_property(v.property_id))
  );
$$;

grant execute on function public.is_staff() to authenticated, anon;
grant execute on function public.my_profile_id() to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.owns_property(uuid) to authenticated;
grant execute on function public.family_has_property(uuid) to authenticated;
grant execute on function public.can_view_visit(uuid) to authenticated;

-- ---------------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.properties      enable row level security;
alter table public.memberships     enable row level security;
alter table public.dispatch_events enable row level security;
alter table public.visits          enable row level security;
alter table public.visit_photos    enable row level security;
alter table public.family_links    enable row level security;
alter table public.leads           enable row level security;
alter table public.invoices        enable row level security;
alter table public.add_on_jobs     enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "staff manage profiles" on public.profiles
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "read own profile" on public.profiles
  for select to authenticated using (user_id = auth.uid());

-- Contact details are the client's to change; role is not.
create policy "update own contact fields" on public.profiles
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and role = public.my_role());

-- ---------------------------------------------------------------------------
-- properties
-- ---------------------------------------------------------------------------
create policy "staff manage properties" on public.properties
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "client reads own properties" on public.properties
  for select to authenticated using (owner_id = public.my_profile_id());

create policy "family reads linked properties" on public.properties
  for select to authenticated using (public.family_has_property(id));

-- ---------------------------------------------------------------------------
-- memberships — client only. Family never sees a membership.
-- ---------------------------------------------------------------------------
create policy "staff manage memberships" on public.memberships
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "client reads own memberships" on public.memberships
  for select to authenticated using (public.owns_property(property_id));

-- ---------------------------------------------------------------------------
-- dispatch_events — staff only; clients see their visit, not the route.
-- ---------------------------------------------------------------------------
create policy "staff manage dispatch events" on public.dispatch_events
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- visits
-- ---------------------------------------------------------------------------
create policy "staff manage visits" on public.visits
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "client reads own visits" on public.visits
  for select to authenticated using (public.owns_property(property_id));

create policy "family reads linked visits" on public.visits
  for select to authenticated using (public.family_has_property(property_id));

-- ---------------------------------------------------------------------------
-- visit_photos
-- ---------------------------------------------------------------------------
create policy "staff manage visit photos" on public.visit_photos
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "viewers read permitted visit photos" on public.visit_photos
  for select to authenticated using (public.can_view_visit(visit_id));

-- ---------------------------------------------------------------------------
-- family_links — the client controls their own sharing
-- ---------------------------------------------------------------------------
create policy "staff manage family links" on public.family_links
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "client reads own family links" on public.family_links
  for select to authenticated using (client_id = public.my_profile_id());

create policy "client invites family" on public.family_links
  for insert to authenticated
  with check (client_id = public.my_profile_id() and public.owns_property(property_id));

create policy "client revokes family" on public.family_links
  for update to authenticated
  using (client_id = public.my_profile_id())
  with check (client_id = public.my_profile_id());

create policy "family reads links about them" on public.family_links
  for select to authenticated using (family_id = public.my_profile_id());

-- ---------------------------------------------------------------------------
-- invoices — client only, and only for properties they own
-- ---------------------------------------------------------------------------
create policy "staff manage invoices" on public.invoices
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "client reads own invoices" on public.invoices
  for select to authenticated using (public.owns_property(property_id));

-- ---------------------------------------------------------------------------
-- add_on_jobs — client only
-- ---------------------------------------------------------------------------
create policy "staff manage add on jobs" on public.add_on_jobs
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "client reads own add on jobs" on public.add_on_jobs
  for select to authenticated using (public.owns_property(property_id));

-- ---------------------------------------------------------------------------
-- leads — staff only, and no grants for anon/authenticated at all.
-- Public submissions go through a server route on the service role.
-- ---------------------------------------------------------------------------
create policy "staff manage leads" on public.leads
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- No table grant for anon: an unauthenticated supabase-js call fails at the
-- privilege layer, before RLS is even consulted. `authenticated` keeps its
-- grant so the staff policy above can do its job for the admin queue.
revoke all on public.leads from anon;
grant select, insert, update, delete on public.leads to service_role;

-- Belt and braces: anon reads nothing anywhere in this schema.
revoke all on all tables in schema public from anon;
