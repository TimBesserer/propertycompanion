# 14 — Staff sign-in locked to an allowlist (applied 2026-12-20)

Change record, not live spec.

## Why

"Staff sign in" in the footer went to the member magic-link page, which takes any email and
creates an account, so it read as a sign-up. The profile trigger also took `role` from sign-up
metadata, which the caller controls. Tim's decision: lock staff to four emails (Tim, John, Andy,
Noah); first time they get an emailed code, then choose a password and reuse it. Billing stays
out of the staff area for now; it is tracked in the spreadsheet.

## What changed

- `supabase/migrations/20261220000000_staff_allowlist.sql`: `staff_allowlist` table seeded with the
  four addresses; `handle_new_user` no longer trusts metadata for `staff`; existing staff not on
  the list are demoted; a trigger refuses the staff role for anyone off the list; removing an
  address demotes that person; `is_staff()` checks the list live.
- `src/lib/staff.ts`: allowlist lookup, account preparation, and the only code path that grants
  the staff role (after an emailed code or link proves the address).
- `/staff` (email + password), `/staff/code` (send and enter the code), `/staff/password` (choose
  a password). Footer link, middleware and `requireStaff` point at `/staff`.
- `ADMIN_FEATURES.billing = false` hides the Billing tab, `/admin/billing` and the "Card payments
  owing" card. Billing code is untouched.
- Member sign-in at `/login` is unchanged.

## Managing the list

Supabase SQL editor:

```sql
insert into public.staff_allowlist (email, full_name) values ('new.person@example.com', 'Name');
delete from public.staff_allowlist where email = 'old.person@example.com';
```

## Follow-up (2026-12-22)

- Members page has an "Add a client" form (`addClient` in `admin/leads/actions.ts`), for people
  who sign up in person. It shares `createMemberRecords` with lead conversion and defaults to an
  active membership.
- With `ADMIN_FEATURES.billing` off, the member page hides its Billing block and Invoices list.
- `20261222000000_explicit_grants.sql` states the table grants outright, so a fresh Supabase
  project works whether or not "Grant API access to new tables automatically" was ticked.
- Allowlist lookup failures are logged (`[staff] ...`); before, they looked like "not on the list".
- Production was moved to a new Supabase project on 2026-12-22 (the old env values pointed at
  nothing usable). Auth email goes through Resend SMTP; `NEXT_PUBLIC_*` variables in Vercel must be
  type Config, not Secret.
