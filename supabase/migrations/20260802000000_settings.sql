-- ===========================================================================
-- settings — small key/value store for things staff change without a deploy:
-- waitlist mode, the Google review link, the manually-counted review total.
-- ===========================================================================

create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

alter table public.settings enable row level security;

create policy "staff manage settings" on public.settings
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

revoke all on public.settings from anon;

-- Defaults. Reads happen server-side through the service role, so no public
-- grant is needed for the marketing site to honour waitlist mode.
-- The contact form feeds the same leads table but has no address field —
-- somebody asking a question hasn't necessarily told us where they live yet.
alter table public.leads alter column address drop not null;

insert into public.settings (key, value) values
  ('waitlist_mode', 'false'::jsonb),
  ('google_review_url', '""'::jsonb),
  ('google_review_count', '0'::jsonb),
  ('etransfer_email', '"hello@propertycompanion.ca"'::jsonb)
on conflict (key) do nothing;
