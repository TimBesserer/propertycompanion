# 15 — Staff area cut back to the basics (applied 2026-12-22)

Change record, not live spec.

## Why

The business is still working out what it offers. The staff area carried tiers, rates, size
bands, storm dispatch, add-on invoicing and campaigns, none of which is in use. Tim's call: start
small and grow. Add a client, keep a work log of visits with photos and notes, read the leads.

## What changed

- Nav is Today, Visits, Clients, Leads. Dispatch, Add-ons, Campaigns and Billing are switched off
  in `ADMIN_FEATURES` (`lib/constants.ts`) and their pages bounce to `/admin`. Nothing was deleted.
- **Clients** (`/admin/members`): "Add a client" takes name, phone, email, address, area, type and
  free-form service notes. No tier, rate or membership row. The list shows the service notes and
  the last finished visit. `ClientForm` replaces `ConvertLeadForm`; converting a lead uses the same
  form and records.
- **Client page**: service notes added; billing, invoices, size band, membership, route order and
  add-on list hidden. "Add a visit for this client" button.
- **Visits** (`/admin/visits`): a work log. "Add a visit" (client, job, date, notes) creates the
  visit and opens it for photos and Done, which sends the report as before. The list is newest
  first with client, job, status, note and photo count. The bulk "book a round" form is no longer
  on the page (`BulkVisitForm` is still in the repo). The Start step is hidden.
- `cottage_check` reads "Property Watch" everywhere, including report emails.
- Today: buttons for Add a visit and Add a client; storm block and launch gates hidden.
- `20261222000100_service_notes.sql` adds `properties.service_notes`.
- Leads page untouched apart from the convert form.
