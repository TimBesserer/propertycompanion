-- ===========================================================================
-- Stripe bookkeeping
--
-- stripe_refs   — our stable key → the Stripe object id, so scripts/stripe-setup.ts
--                 is idempotent and the app never hunts for objects by name.
-- stripe_events — every processed event id, so a webhook replay is a no-op.
-- ===========================================================================

create table public.stripe_refs (
  key text primary key,
  stripe_id text not null,
  kind text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger stripe_refs_set_updated_at
  before update on public.stripe_refs
  for each row execute function public.set_updated_at();

create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

alter table public.stripe_refs enable row level security;
alter table public.stripe_events enable row level security;

create policy "staff read stripe refs" on public.stripe_refs
  for select to authenticated using (public.is_staff());

create policy "staff read stripe events" on public.stripe_events
  for select to authenticated using (public.is_staff());

revoke all on public.stripe_refs from anon;
revoke all on public.stripe_events from anon;

-- Writes to both tables happen only through the service role (setup script and
-- the webhook route), so they get no insert/update policy at all.
