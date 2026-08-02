# Prompt 05 — Client portal shell

Build the logged-in client experience at `/portal`. Audience skews 65+ and their adult kids: **calm, large, obvious**. No dashboards-for-dashboards' sake — the portal answers three questions: *Did you come? What did you do? What do I owe?* (Photos deepen in prompt 06; payments in prompt 07.)

## Layout

- Portal layout: brand header (logo → /portal), simple nav — Home, Visits, Billing, Family, Help — as large tap targets (bottom tab bar on mobile, top nav on desktop), sign-out. Every page keeps the phone number in the footer: "Rather talk? Call or text {phone}, 7am–9pm."
- Family-role users get a reduced nav: Home, Visits, Help (no Billing, no Family management).

## Pages

1. **`/portal` Home** —
   - Greeting by first name; the property address (selector if a client owns multiple properties, e.g. home + cottage).
   - "Latest visit" card: date, type in plain words ("Snow cleared — driveway, ridge, front walk salted"), first photo thumbnail, link to the visit.
   - "What's next" card: next scheduled visit if any, else season-appropriate copy ("We come automatically whenever 5 cm falls — no need to call.").
   - Membership summary card: tier name, what's included (short list), monthly price, "founding member" badge, cancel-anytime line linking to /portal/billing.
2. **`/portal/visits`** — reverse-chronological visit timeline grouped by month: each entry shows date, plain-language type + `client_visible_note`, photo count, thumbnail strip; tap → `/portal/visits/[id]` detail (full note, all photos — prompt 06 finishes the gallery). Empty state: warm copy for pre-first-visit members.
3. **`/portal/billing`** — placeholder structure for prompt 07: membership + price, billing method, invoice list (seeded data), and a **"Need to stop or pause?"** section — honest copy + a cancel-request button that flags staff (creates a row staff see; no dark patterns, and the phone number right beside it). Hidden for family role.
4. **`/portal/family`** — client-only: explain the family share ("They'll see the photo after every visit — never your billing."), list current links with status, invite by email (creates `family_links` invited row + Resend invite email with magic-link signup), revoke button with confirm.
5. **`/portal/help`** — the FAQ subset relevant to members + the phone number, huge.

## Family invite flow

- Invite email: "{Client name} wants you to see Property Companion's visit reports for {address}." CTA → signup/login; on first login with a matching invite_email, activate the link and land on /portal with the linked property's visits.
- A family user with links to multiple properties gets the property selector too.

## Conventions

- Server Components + Server Actions; data access respects RLS (use the user-scoped server client, never the admin client, for portal reads).
- Plain-language mapping for visit types lives in one place (`lib/visit-labels.ts`).
- Loading and error states everywhere; error states include the phone number.

## Acceptance criteria

- Seeded client sees home, timeline, membership; seeded family user sees visits but no billing/family pages (nav and direct URL both).
- Invite → email → signup → family sees the property's visits end-to-end locally.
- Cancel-request creates the staff-visible flag and confirms warmly to the client.
- Everything usable at 200% browser zoom; keyboard navigable; AA contrast.
- Build/lint/typecheck pass.
