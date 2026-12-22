-- Free-form notes about the arrangement with a client ("weekly visit starting
-- Jan 5", "every two weeks"). Shown on the client list and on each visit.
alter table public.properties add column if not exists service_notes text;
