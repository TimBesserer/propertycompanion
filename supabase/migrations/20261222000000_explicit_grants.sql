-- ===========================================================================
-- Explicit table grants (2026-12-22)
--
-- The earlier migrations assumed Supabase grants table access to the API
-- roles automatically and only revoked where needed. New projects can be
-- created with "Grant API access to new tables automatically" switched off,
-- which leaves every table unreachable. State the grants outright so a fresh
-- setup no longer depends on that checkbox. RLS still decides what a signed-in
-- user can see; anon gets nothing; staff_allowlist stays service-role only.
-- Safe to re-run.
-- ===========================================================================

grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
alter default privileges in schema public grant all on tables to authenticated, service_role;

revoke all on all tables in schema public from anon;
revoke all on public.staff_allowlist from authenticated;
