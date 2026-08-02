-- ===========================================================================
-- notifications — the log of everything we sent a member.
--
-- "Did Mrs. K get her text?" has to be answerable in five seconds. Prompt 09
-- adds the sms channel on top of the same table; nothing here is email-specific.
-- ===========================================================================

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid references public.visits(id) on delete cascade,
  dispatch_event_id uuid references public.dispatch_events(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  property_id uuid references public.properties(id) on delete cascade,
  kind text not null,
  channel text not null check (channel in ('email', 'sms')),
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped', 'dry_run')),
  recipient text,
  provider_id text,
  error text,
  payload jsonb not null default '{}'::jsonb,
  -- One report per person per visit, one announcement per person per storm.
  dedupe_key text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_visit_id_idx on public.notifications (visit_id);
create index notifications_profile_id_idx on public.notifications (profile_id);
create index notifications_property_id_idx on public.notifications (property_id);
create index notifications_dispatch_event_id_idx on public.notifications (dispatch_event_id);
create index notifications_created_at_idx on public.notifications (created_at desc);
create unique index notifications_dedupe_key_key on public.notifications (dedupe_key)
  where dedupe_key is not null;

alter table public.notifications enable row level security;

-- Staff only. A client asking "did you send it?" gets a person, not a table.
create policy "staff manage notifications" on public.notifications
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

revoke all on public.notifications from anon;
