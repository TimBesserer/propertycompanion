-- ===========================================================================
-- Staff allowlist (2026-12-20)
--
-- Staff access is locked to a short list of email addresses. Nobody becomes
-- staff by signing up: the app promotes a profile only after the person has
-- proved they hold an allowlisted address (emailed code or link), and the
-- database refuses the staff role for anyone else.
--
-- To add someone:    insert into public.staff_allowlist (email, full_name) values ('x@example.com', 'Name');
-- To remove someone: delete from public.staff_allowlist where email = 'x@example.com';
--                    (their profile drops back to 'client' at once)
-- ===========================================================================

create table public.staff_allowlist (
  email text primary key check (email = lower(btrim(email))),
  full_name text,
  created_at timestamptz not null default now()
);

-- Service role only. No policies, no grants: the app reads this server-side.
alter table public.staff_allowlist enable row level security;
revoke all on public.staff_allowlist from anon, authenticated;

insert into public.staff_allowlist (email, full_name) values
  ('tbesserer@gmail.com', 'Tim Besserer'),
  ('johnclayton105@gmail.com', 'John Clayton'),
  ('andy.besserer@gmail.com', 'Andy'),
  ('noahclayton1287@gmail.com', 'Noah')
on conflict (email) do nothing;

-- Is this auth user's sign-in email on the list? Goes by auth.users, never by
-- profiles.email, which the user can edit.
create or replace function public.user_is_staff_allowlisted(p_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
      from auth.users u
      join public.staff_allowlist a on a.email = lower(u.email)
     where u.id = p_user_id
  );
$$;

revoke execute on function public.user_is_staff_allowlisted(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- New users never get a role from sign-up metadata. Before this migration the
-- trigger trusted raw_user_meta_data ->> 'role', which the caller supplies.
-- ---------------------------------------------------------------------------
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
      case when new.raw_user_meta_data ->> 'role' = 'family' then 'family' else 'client' end
    );
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Anyone holding the staff role today who is not on the list loses it.
-- ---------------------------------------------------------------------------
update public.profiles
   set role = 'client',
       updated_at = now()
 where role = 'staff'
   and (user_id is null or not public.user_is_staff_allowlisted(user_id));

-- ---------------------------------------------------------------------------
-- The staff role can only be written for an allowlisted, signed-up user.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_staff_allowlist()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'staff'
     and (new.user_id is null or not public.user_is_staff_allowlisted(new.user_id)) then
    raise exception 'staff role is limited to the staff allowlist';
  end if;
  return new;
end;
$$;

create trigger profiles_enforce_staff_allowlist
  before insert or update of role, user_id on public.profiles
  for each row execute function public.enforce_staff_allowlist();

-- Taking an address off the list demotes that person straight away.
create or replace function public.demote_removed_staff()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.email = old.email then
    return new;
  end if;

  update public.profiles p
     set role = 'client',
         updated_at = now()
    from auth.users u
   where p.user_id = u.id
     and p.role = 'staff'
     and lower(u.email) = old.email;

  return coalesce(new, old);
end;
$$;

create trigger staff_allowlist_demote
  after delete or update on public.staff_allowlist
  for each row execute function public.demote_removed_staff();

-- RLS checks the list live as well, so a stale role can never read staff data.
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
  ) and public.user_is_staff_allowlisted(auth.uid());
$$;
