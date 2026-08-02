-- ===========================================================================
-- Property Companion — core schema
-- Build for 25 members, architect for 350: plain tables, real FKs, no
-- premature abstraction, but nothing that boxes us in either.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles — extends auth.users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  role text not null default 'client' check (role in ('client', 'family', 'staff')),
  full_name text,
  phone text,
  email text,
  contact_pref text not null default 'text' check (contact_pref in ('text', 'email', 'phone')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_user_id_idx on public.profiles (user_id);
create index profiles_email_idx on public.profiles (lower(email));
create index profiles_role_idx on public.profiles (role);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- A profile row exists for every auth user from the moment they sign in.
-- If staff pre-created a phone-only profile with this email, adopt it instead
-- of creating a duplicate — that is the lead-conversion path from prompt 04.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_id uuid;
begin
  select id into existing_id
    from public.profiles
   where user_id is null
     and email is not null
     and lower(email) = lower(new.email)
   limit 1;

  if existing_id is not null then
    update public.profiles
       set user_id = new.id,
           updated_at = now()
     where id = existing_id;
  else
    insert into public.profiles (user_id, email, full_name, role)
    values (
      new.id,
      new.email,
      coalesce(new.raw_user_meta_data ->> 'full_name', null),
      coalesce(new.raw_user_meta_data ->> 'role', 'client')
    );
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- properties
-- ---------------------------------------------------------------------------
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  address text not null,
  city text,
  area text not null default 'soo' check (area in ('soo', 'st_joseph')),
  type text not null default 'home' check (type in ('home', 'cottage')),
  driveway_notes text,
  lawn_notes text,
  access_notes text,
  route_order int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index properties_owner_id_idx on public.properties (owner_id);
create index properties_route_order_idx on public.properties (route_order);

create trigger properties_set_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- memberships
-- Monthly only. There is no annual/prepaid shape in this table by design.
-- ---------------------------------------------------------------------------
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  tier text not null check (tier in ('seasons', 'seasons_plus', 'cottage_watch')),
  monthly_price_cents int not null check (monthly_price_cents > 0),
  status text not null default 'pending' check (status in ('pending', 'active', 'paused', 'cancelled')),
  billing_method text check (billing_method in ('card', 'etransfer')),
  stripe_customer_id text,
  stripe_subscription_id text,
  started_on date,
  ended_on date,
  is_founding boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index memberships_property_id_idx on public.memberships (property_id);
create index memberships_status_idx on public.memberships (status);
create index memberships_stripe_subscription_id_idx on public.memberships (stripe_subscription_id);

create trigger memberships_set_updated_at
  before update on public.memberships
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- dispatch_events — one storm, one route run
-- ---------------------------------------------------------------------------
create table public.dispatch_events (
  id uuid primary key default gen_random_uuid(),
  event_date date not null default current_date,
  trigger_note text,
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index dispatch_events_event_date_idx on public.dispatch_events (event_date desc);

create trigger dispatch_events_set_updated_at
  before update on public.dispatch_events
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- visits
-- ---------------------------------------------------------------------------
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  dispatch_event_id uuid references public.dispatch_events(id) on delete set null,
  visit_type text not null check (
    visit_type in (
      'mow', 'fertilize', 'leaf_cleanup', 'eavestrough', 'snow',
      'cottage_check', 'handyman', 'junk', 'christmas_lights', 'other'
    )
  ),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'dispatched', 'in_progress', 'done', 'skipped')),
  scheduled_for timestamptz,
  completed_at timestamptz,
  tech_notes text,
  client_visible_note text,
  skip_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index visits_property_id_idx on public.visits (property_id);
create index visits_dispatch_event_id_idx on public.visits (dispatch_event_id);
create index visits_property_completed_idx on public.visits (property_id, completed_at desc);
create index visits_status_idx on public.visits (status);

create trigger visits_set_updated_at
  before update on public.visits
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- visit_photos — storage paths only; the bucket is private, reads are signed
-- ---------------------------------------------------------------------------
create table public.visit_photos (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits(id) on delete cascade,
  storage_path text not null,
  thumb_path text,
  caption text,
  sort_order int not null default 0,
  kind text not null default 'general' check (kind in ('before', 'after', 'general')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index visit_photos_visit_id_idx on public.visit_photos (visit_id, sort_order);

create trigger visit_photos_set_updated_at
  before update on public.visit_photos
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- family_links — the client's opt-in is what creates access
-- ---------------------------------------------------------------------------
create table public.family_links (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  family_id uuid references public.profiles(id) on delete set null,
  property_id uuid not null references public.properties(id) on delete cascade,
  invite_email text not null,
  invited_name text,
  status text not null default 'invited' check (status in ('invited', 'active', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, property_id)
);

create index family_links_client_id_idx on public.family_links (client_id);
create index family_links_family_id_idx on public.family_links (family_id);
create index family_links_property_id_idx on public.family_links (property_id);
create index family_links_invite_email_idx on public.family_links (lower(invite_email));

create trigger family_links_set_updated_at
  before update on public.family_links
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- leads — public reservation requests. No public grants at all; inserts come
-- through a server route using the service role after Zod validation.
-- ---------------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  address text not null,
  area text check (area in ('soo', 'st_joseph')),
  service_interest text,
  heard_from text,
  notes text,
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'won', 'lost')),
  converted_property_id uuid references public.properties(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index leads_status_idx on public.leads (status);
create index leads_created_at_idx on public.leads (created_at desc);

create trigger leads_set_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- invoices — the unified ledger for both rails (card and e-transfer)
-- ---------------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid references public.memberships(id) on delete set null,
  property_id uuid not null references public.properties(id) on delete cascade,
  period_label text not null,
  amount_cents int not null,
  tax_cents int not null default 0,
  total_cents int not null default 0,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'void')),
  method text not null default 'etransfer' check (method in ('card', 'etransfer')),
  stripe_invoice_id text,
  paid_at timestamptz,
  line_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invoices_property_id_idx on public.invoices (property_id);
create index invoices_membership_id_idx on public.invoices (membership_id);
create index invoices_status_idx on public.invoices (status);
create unique index invoices_stripe_invoice_id_key on public.invoices (stripe_invoice_id)
  where stripe_invoice_id is not null;

create trigger invoices_set_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- add_on_jobs — handyman, junk runs, lights. Feed invoices.
-- ---------------------------------------------------------------------------
create table public.add_on_jobs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  job_type text not null check (job_type in ('handyman', 'junk', 'christmas_lights', 'gutter_guards', 'other')),
  description text,
  hours numeric(5, 2),
  amount_cents int not null default 0,
  status text not null default 'requested' check (status in ('requested', 'scheduled', 'done', 'invoiced')),
  visit_id uuid references public.visits(id) on delete set null,
  scheduled_for date,
  invoice_id uuid references public.invoices(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index add_on_jobs_property_id_idx on public.add_on_jobs (property_id);
create index add_on_jobs_visit_id_idx on public.add_on_jobs (visit_id);
create index add_on_jobs_invoice_id_idx on public.add_on_jobs (invoice_id);
create index add_on_jobs_status_idx on public.add_on_jobs (status);

create trigger add_on_jobs_set_updated_at
  before update on public.add_on_jobs
  for each row execute function public.set_updated_at();
