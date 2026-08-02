-- ===========================================================================
-- SMS channel
--
-- profiles.sms_opt_out   — set by a STOP reply. Nothing may ever text a
--                          profile with this flag set; it is checked in
--                          channelsFor(), not at each call site.
-- inbound_messages       — every reply. Seniors text back "thank you" and
--                          questions, and a human answers. Nothing here is
--                          auto-replied to.
-- ===========================================================================

alter table public.profiles
  add column if not exists sms_opt_out boolean not null default false;

create table public.inbound_messages (
  id uuid primary key default gen_random_uuid(),
  from_number text not null,
  body text,
  profile_id uuid references public.profiles(id) on delete set null,
  provider_id text,
  forwarded_at timestamptz,
  created_at timestamptz not null default now()
);

create index inbound_messages_created_at_idx on public.inbound_messages (created_at desc);
create index inbound_messages_profile_id_idx on public.inbound_messages (profile_id);
create unique index inbound_messages_provider_id_key on public.inbound_messages (provider_id)
  where provider_id is not null;

alter table public.inbound_messages enable row level security;

create policy "staff manage inbound messages" on public.inbound_messages
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

revoke all on public.inbound_messages from anon;
