# BUILDLOG

One-session build of the Property Companion platform, prompts 01 → 10.

**Mode: offline.** No `.env.local`, no Supabase CLI on PATH, no Stripe/Resend/Twilio keys at build
time. Everything is written to run cleanly once linked; external calls sit behind dry-run guards.
Checks that need a live service are recorded in `MANUAL-CHECKS.md`.

Environment: Node v24.12.0, npm 11.9.0, Next.js 15.5.22, Windows 11.

---

## Prompt 01 — Scaffold

**Built**

- Hand-rolled Next.js 15 App Router scaffold (no `create-next-app`: it wants an empty dir and this
  repo already had `docs/`, `prompts/`, `assets/`). TypeScript strict, ESLint (`next/core-web-vitals`
  + `next/typescript`), Tailwind 3.4, `src/` dir, `@/*` alias.
- `tailwind.config.ts` with the brand tokens from CLAUDE.md: `navy`/`navy-dark`, `amber`/`amber-lt`,
  `ink`, `bg`, `line`, `slate`; `serif: Georgia` (body), `sans: Helvetica Neue/Arial` (headings/UI);
  a font-size scale whose `base` is **19px/1.6**.
- `globals.css`: `html { font-size: 19px }`, Georgia body on `#fdfcfa` with `#22303c` text, sans
  headings, a global 4px amber `:focus-visible` ring, `prefers-reduced-motion` handling, and the
  `.container-pc` / `.skip-link` helpers.
- Route groups: `(marketing)` (header + footer + skip link), `(portal)/portal`, `(admin)/admin` —
  the latter two render "coming soon" placeholders.
- Brand assets copied to `public/brand/`; `src/app/icon.svg` is the favicon. `BrandLockup` renders
  the horizontal SVG; `BrandIcon` inlines the house so it can take `currentColor` on navy.
- Clients: `lib/supabase/client.ts` (browser), `server.ts` (cookie-based `@supabase/ssr`),
  `admin.ts` (service role, `import 'server-only'`), `lib/stripe.ts` (SDK pinned to
  `2024-12-18.acacia`, CAD constant).
- UI primitives: `Button`/`ButtonLink` (amber/navy/ghost/danger, 52–60px min height), `Card`,
  `Input`/`Textarea`/`Select` (56px min height), `Label`/`FieldError`, `PhoneLink`/`PhoneButton`.
- `lib/constants.ts`: business facts, the placeholder phone in **one** constant, pilot numbers,
  the three tiers with prices in cents + feature lists, add-on prices, never-offered list, trust
  pillars, and the tested copy fragments.
- `lib/money.ts`: `formatCents`, `formatMonthly`, `formatMonthlyRange`, `formatWithTaxSuffix`,
  `breakdown()` (subtotal → 13% HST → total), `TAX_SUFFIX = '+ HST'`, `taxEnabled()` defaulting on.
- `.env.example` with every variable; `.env*` gitignored except the example.
- Scripts: `dev`, `build`, `lint`, `typecheck` (+ `test`, `test:e2e`, `seed`, `stripe:setup` for
  later prompts).

**Decisions**

- **Tailwind 3.4, not 4.** CLAUDE.md says "wire tokens into the Tailwind config"; v3's
  `tailwind.config.ts` is the boring, well-documented path for a two-person company.
- **Money and tax helpers landed in prompt 01** (`lib/money.ts`) even though tax is a prompt-07
  concern, because prompt 03 requires every displayed price to pull its "+ HST" suffix from a
  shared formatter. One formatter, used from the first page onward.
- `next/image` renders the SVG lockup with `unoptimized` rather than enabling
  `dangerouslyAllowSVG` globally — same result, smaller blast radius for the prompt-10 CSP work.
- `src/types/database.types.ts` starts as a stub so prompt 01 compiles; prompt 02 replaces it.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Marketing layout renders header (logo + phone button) and footer trust line | **Verified** — `SiteHeader`/`SiteFooter` render in `(marketing)/layout.tsx`; footer prints `COPY.trustStrip` = "Insured · Police-checked · Billed monthly, never a season ahead". Build prerendered `/` successfully. |
| `/portal` and `/admin` render placeholder layouts | **Verified** — both listed as static routes in the build output. |
| Body text Georgia 19px on `#fdfcfa`; sample Button amber with white text | **Verified** — `globals.css` sets `html{font-size:19px}` + Georgia + `bg-bg`; `Button` variant `amber` is `bg-amber text-white`. |
| `npm run build`, `lint`, `typecheck` pass | **Verified** — build ✓ (7 static routes), `✔ No ESLint warnings or errors`, `tsc --noEmit` clean. |
| `.env.example` complete | **Verified** — covers Supabase (3), Stripe (4), Resend (3), Twilio (4), site URL, `TAX_ENABLED`, `SEED_STAFF_EMAIL`. |

**Deferred:** visual `npm run dev` confirmation in a browser (see MANUAL-CHECKS #1).

---

## Prompt 02 — Database schema, RLS, auth

**Built**

- `supabase/migrations/20260801000000_core_schema.sql` — all ten tables with `id uuid pk`,
  `created_at`, `updated_at` + trigger, CHECK constraints on every status/enum-ish column, indexes
  on every FK plus `visits(property_id, completed_at desc)` and `leads(status)`.
- `20260801000100_rls.sql` — RLS on every table, with SECURITY DEFINER helpers (`is_staff`,
  `my_profile_id`, `my_role`, `owns_property`, `family_has_property`, `can_view_visit`) so a policy
  on `profiles` can read `profiles` without recursing.
- `20260801000200_storage.sql` — private `visit-photos` bucket, **no** `storage.objects` policies at
  all, 15 MB limit, image MIME allow-list.
- Auth: `/login` (magic link only, one large email field, phone fallback beside it), `/auth/callback`
  (code exchange + role routing), `/auth/auth-code-error` (expired-link page with the phone number),
  `sendMagicLink`/`signOut` server actions.
- `src/middleware.ts` — session refresh + first-pass gate on `/portal` and `/admin`.
- `src/lib/auth.ts` — `getProfile`, `requireProfile`, `requireStaff` (redirects), `assertStaff`
  (throws, for server actions), `homeForRole`. Portal and admin layouts call these, so the guard is
  server-side, not middleware-only.
- `src/lib/safe-redirect.ts` — `safeNextPath` blocks `//host` and scheme-relative open redirects on
  the auth callback.
- `src/types/database.types.ts` (hand-authored, see decision below) and `src/types/domain.ts`
  (unions + row aliases).
- `scripts/seed.ts` — idempotent: staff user from `SEED_STAFF_EMAIL`, three clients across all three
  tiers (Seasons+/card, Seasons/e-transfer, Cottage Watch/e-transfer), one **active** family link
  (Sarah in Toronto → Margaret's house), a 2026-12-14 "9 cm overnight" dispatch event with completed
  visits, real generated JPEGs uploaded to the private bucket (full + `_thumb`), before/after pair on
  the eavestrough visit, five invoices across both rails, two leads.

**Decisions**

- **`database.types.ts` is hand-authored this session.** The Supabase CLI is not installed in this
  environment, so `supabase gen types` could not run. The file mirrors the migrations exactly,
  including `Relationships` entries (without them, nested selects type as `SelectQueryError`). It
  also declares tables that later prompts' migrations create (`settings`, `cancel_requests`,
  `notifications`, `stripe_refs`, `stripe_events`, `inbound_messages`) and `profiles.sms_opt_out`,
  so the type file stays a single artifact instead of being rewritten six times. **Replace it with
  real CLI output once linked** — the command is in the README and in MANUAL-CHECKS.
- **Upgraded `@supabase/ssr` 0.5.2 → 0.12.4.** 0.5.2's `createServerClient` returns
  `SupabaseClient<Database, SchemaName, Schema>`, but supabase-js 2.111 changed the second generic
  to `ClientOptions`. The mismatch silently resolved every table type to `never`
  (`.select('role')` failed to compile). Worth recording: this failure mode looks like a bad schema
  type, not a version skew.
- **Visit types follow prompt 02, not CLAUDE.md.** Prompt 02 drops `walkway` and adds
  `christmas_lights`. Later prompt wins. Walkway work is part of every snow visit anyway — it's in
  the client-visible note, not a separate visit type.
- **`memberships.status` gains `pending`** (prompt 02) over CLAUDE.md's three values — the lead
  conversion in prompt 04 needs somewhere to put a member who hasn't started service yet.
- **`leads` keeps its `authenticated` grant, loses `anon` entirely.** "No public grants" is enforced
  as: `revoke all on public.leads from anon` plus a blanket
  `revoke all on all tables in schema public from anon`. Keeping the `authenticated` grant lets the
  staff-only RLS policy actually govern the admin queue; revoking it would have made the policy dead
  code and forced every admin read through the service role.
- Added `visits.skip_reason` (prompt 08 requires a reason on skip) and `invoices.tax_cents` /
  `total_cents` (prompt 07 requires the HST line on both rails) at schema time rather than migrating
  twice.
- `handle_new_user` **adopts** an existing profile row whose email matches and whose `user_id` is
  null. That is what makes prompt 04's "convert a phone-only lead now, they sign in later" path work
  without creating a duplicate profile.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| `supabase db push` applies cleanly to a fresh project; seed runs end-to-end | **Deferred** — no Supabase project or CLI in this environment. MANUAL-CHECKS #2. |
| Magic-link login works locally; role routing verified | **Deferred** — needs a live auth service. MANUAL-CHECKS #3. Code path verified by compilation and by inspection: `/auth/callback` reads `profiles.role` and sends staff to `/admin`. |
| Manual RLS check (client A vs client B, family vs invoices, anon vs leads) | **Deferred** — MANUAL-CHECKS #4 has the exact supabase-js snippets and expected failures. |
| Build/lint/typecheck pass | **Verified** — build ✓ (10 routes, middleware 92.7 kB), lint ✓, `tsc --noEmit` ✓. |

---

## Prompt 03 — Marketing site

**Built**

All seven public routes, static (`○` in the build output) except the two auth pages:

- **`/`** — ported section by section from the original single-page site: navy-gradient hero with the
  tested headline, founding banner (25 memberships, founding rate for year one, monthly, cancel
  anytime, nobody pays a season ahead), three how-it-works steps, the three membership cards, the
  navy trust band, the amber-lt family section ending on "It's the text that replaces the worry",
  and the seven FAQs.
- **`/memberships`** — full inclusion lists per tier, a worked HST example (subtotal → 13% → total),
  all four add-on groups with prices, the honest exclusions block (pesticide licensing line
  verbatim), and the founding-member deal.
- **`/cottage-watch`** — what a check covers (security, heat, sump/water, leak scan, after-storm),
  fall closing, "the photo report is the whole product", add-ons, "our own cottage is on St. Joe's".
- **`/families`** — the Toronto-daughter page: the specific winter worry (the plow ridge at 6am),
  four-step how-it-works, how the family share works and that family never sees billing, paying from
  away. Given its own OpenGraph title/description since this is the Facebook/SEO landing target.
- **`/faq`** — all 14 Q&As (the 7 from the original plus HST, cancelling, service area, insurance
  certificate, missed storms, being home, and "can my daughter pay").
- **`/contact`** — phone-first: the number at 4xl in an amber-bordered card, a tappable call button,
  hours, email, service area. The message form is prompt 04's (shared lead pipeline).
- **`/reserve`** — heading "Reserve one of the 25 founding spots" + what happens next; the form is
  prompt 04.
- `sitemap.ts`, `robots.ts` (disallows `/portal`, `/admin`, `/api/`, `/auth/`, `/login`),
  `opengraph-image.tsx` (the lockup on the navy gradient, 1200×630, via `next/og`).
- `lib/faq.ts` (single FAQ source, `homePage` flag picks the seven), `components/marketing/FaqList`
  (native `<details>`), `components/marketing/TierCards` + `tierPriceLabel()`.

**Decisions**

- **Found the original site.** `C:\Work\NorthWatch\property-companion-website.html` was on disk, so
  the hero, founding banner, three steps, tier bullets, trust badges, family section and all seven
  FAQs are ported **verbatim** rather than rewritten. `TIERS` in `lib/constants.ts` gained
  `tagline`, `priceNote`, `ctaLabel` and a longer `detail[]` so the card bullets stay the tested
  ones while `/memberships` can go deeper.
- **Zero client JS on the marketing site.** Mobile nav and the FAQ accordion are both native
  `<details>`; nothing else needs interaction. The pages ship 103 kB of shared framework JS and
  145–175 B of their own.
- The original's `#f2f5f7` section background is kept for the membership band — it is not in the
  brand token list but it is in the tested design, and inventing a token for one band would be worse.
- Competitor stays unnamed on `/families`, per the brief.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| All 7 routes render with real copy, no lorem ipsum | **Verified** — build lists `/`, `/memberships`, `/cottage-watch`, `/families`, `/faq`, `/contact`, `/reserve`; copy is ported from the original site and `docs/product-brief.md`. |
| Lighthouse mobile on `/`: perf ≥ 90, a11y ≥ 95, SEO ≥ 95 | **Deferred** — needs a running browser. MANUAL-CHECKS #5. Structurally favourable: fully static, zero page JS, no web fonts, no third-party scripts. |
| Every page shows the phone number without scrolling on mobile | **Verified by construction** — `PhoneButton` sits in `SiteHeader`, which every marketing page renders, and it is never hidden at any breakpoint (only its label collapses below `sm`). |
| No prepay language; "billed monthly, never a season ahead" on home, memberships, footer | **Verified** — `grep "season ahead"` returns 9 hits, all negations; the phrase appears in the home founding banner + trust pillar, the memberships founding block, and `COPY.trustStrip` in the footer. `grep -niE "prepay\|pay up front\|annual plan"` returns 4 hits, all of them denials. |
| Every displayed price carries "+ HST" from a shared formatter | **Verified** — `grep '\$[0-9]'` across `src/app` and `src/components` returns **nothing**: every price renders through `formatMonthly`, `formatMonthlyRange`, `formatWithTaxSuffix` or `formatCents`, all in `lib/money.ts`. |
| Build/lint/typecheck pass | **Verified** — build ✓ (19 routes), lint ✓, typecheck ✓. |

---

## Prompt 04 — Booking / reservation flow

**Built**

- `20260802000000_settings.sql` — `settings` key/value table (staff-only RLS, no anon grant) seeded
  with `waitlist_mode`, `google_review_url`, `google_review_count`, `etransfer_email`. Also drops
  `NOT NULL` from `leads.address`, because a contact-page message has no address.
- `lib/schemas/lead.ts` (Zod, shared client↔server) + `lib/schemas/lead-options.ts` (option lists
  and `serviceLabel`, Zod-free so the client bundle doesn't carry a validator it never runs).
- `lib/actions/leads.ts` — `submitReservation` and `submitContactMessage`: honeypot, Zod parse,
  in-memory rate limit (5 per 10 minutes per IP), insert through the **service-role** client because
  `leads` has no public grant, then the staff email. A failed email never loses the lead.
- `lib/rate-limit.ts` — sliding window in a Map, with a sweep. No CAPTCHA anywhere.
- `lib/email/send.ts` — the single exit point for email. No `RESEND_API_KEY` ⇒ dry run: logs the
  payload, returns `{ dryRun: true }`, never throws. `lib/email/components/EmailShell.tsx` gives
  every message the navy header and the phone number in the footer.
- `lib/email/templates/LeadNotification.tsx` + `leadNotificationText()` — phone-screen layout, the
  lead's number as a one-tap `tel:` link, subject
  `New founding-spot request — {name} ({service})`.
- `/reserve` — the full form (name, phone, optional email, address, area, need, heard-from, notes),
  tier preselected from `?tier=`, and a revealed "your parents' address / best way to reach them"
  block when *for my parents' home* is chosen. Warm success state with the three next steps and the
  phone number; failure state apologises and shows the number big.
- `/contact` — the same pipeline, `service_interest = 'contact'`.
- `/admin/leads` — newest first, status chips, `open` by default on new leads, one-tap Call/Text/
  Email, five status buttons, editable notes, and the **Won → make them a member** convert form
  (profile + property + `pending` membership, tier and price prefilled from the tier defaults but
  every field editable). Stat row: new / won / members vs the 25 cap, with the "Route is full —
  start the spring waitlist" banner at the cap. Waitlist toggle flips `/reserve` copy immediately.
- `components/admin/AdminNav.tsx` + admin layout: staff nav with the `{n} new leads` badge, sign-out.

**Decisions**

- **Leads are inserted with the service role, not a public grant.** The public form is anonymous, so
  either `anon` gets INSERT on `leads` or the write goes through a server action holding the service
  key. The second is the only one that keeps `anon` at zero privileges — which is what prompt 02's
  RLS promises and what prompt 10 will test.
- **Waitlist mode is read server-side per request** (`export const dynamic = 'force-dynamic'` on
  `/reserve`) rather than baked at build time, so the toggle really does work without a deploy.
- **The parents' block rides in `notes`,** not new columns. Quoting is human — the GM reads the note.
- `settings` is read through the service role rather than granting `anon` SELECT, so the marketing
  site can honour waitlist mode without opening a table to the public internet.
- Splitting `lead-options.ts` out of `lead.ts` cut `/reserve` from 17.8 kB to **4.55 kB** of page JS:
  importing the Zod schema module into a Client Component had been bundling Zod itself.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Form creates a lead, sends the staff email, shows the warm success state; invalid input never reaches the DB | **Partly verified** — validation, honeypot and the "invalid never reaches the DB" ordering are verified by reading the action (Zod parses before any DB call) and are covered by unit tests in prompt 10. The actual insert + Resend delivery is **deferred** (MANUAL-CHECKS #6). |
| Anon cannot read/write leads through supabase-js | **Deferred** — enforced by `revoke all on public.leads from anon`; verification is MANUAL-CHECKS #4. |
| Lead → Won → client + property + pending membership | **Deferred** — MANUAL-CHECKS #6. Code path verified by compilation; the membership is created with `status: 'pending'` and no Stripe call. |
| Waitlist toggle flips /reserve copy without a deploy | **Verified by construction** — `/reserve` is `force-dynamic` and reads `settings.waitlist_mode` per request; the toggle `revalidatePath`s `/reserve`. Live click-through is MANUAL-CHECKS #6. |
| Contact-page form uses the same pipeline | **Verified** — `/contact` renders `ContactForm`, which calls `submitContactMessage` in the same module as `submitReservation`, inserting into the same `leads` table. |
| Build/lint/typecheck pass | **Verified** — build ✓ (18 routes), lint ✓, typecheck ✓. |

---

## Prompt 05 — Client portal

**Built**

- `20260803000000_cancel_requests.sql` — `cancel_requests` (staff manage; client may SELECT own and
  INSERT for a property they own). "Cancel anytime" now has a table behind it.
- Portal layout: brand header, sign-out, and `PortalNav` — a **fixed bottom tab bar on phones**,
  a top row on desktop, 60px targets, always labelled. Family-role users get three tabs (Home,
  Visits, Help); clients get five. Footer on every page: "Rather talk? Call or text …, 7am–9pm."
- **`/portal`** — greeting by first name, property address, property selector when there's more than
  one, "Latest visit" card (date, plain-language note, cover thumbnail, link), "What's next" card
  (next scheduled visit, else "We come automatically whenever 5 cm falls — no need to call."), and
  the membership summary with the founding badge and the cancel-anytime line. The membership card is
  not rendered for family users **and its query isn't even issued**.
- **`/portal/visits`** — reverse-chronological timeline grouped by month, each entry showing plain
  type label, `client_visible_note`, a thumbnail strip and a photo count. Warm empty state for
  pre-first-visit members.
- **`/portal/visits/[id]`** — date, summary, full-width photos with captions (the lightbox and
  before/after pairing land in prompt 06).
- **`/portal/billing`** — membership + price + founding badge, billing method in plain words, invoice
  history with the HST line spelled out, and the honest **"Need to stop or pause?"** block:
  one `CancelRequestForm`, optional reason, no retention flow, phone number beside the button. Emails
  staff on submit.
- **`/portal/family`** — explains the share ("They'll see the photo after every visit — never your
  billing"), lists links with status, invite-by-email form, and a revoke that confirms once.
- **`/portal/help`** — the member-relevant FAQ subset, the number at 4xl, and a note about how
  magic links behave.
- `lib/portal.ts` (`getVisibleProperties`, `pickProperty`, `activateFamilyInvites`, `isFamily`),
  `lib/visit-labels.ts` (type → plain language, statuses, America/Toronto date formatting in one
  place), `lib/photos.ts` (RLS-checked read, then batch-signed 1-hour URLs).
- `portal/error.tsx` and `portal/not-found.tsx` — both carry the phone number.
- Email templates: `FamilyInvite` ("{client} wants you to see the visit reports for {address}") and
  `StaffNote` for internal alerts.

**Decisions**

- **`lib/photos.ts` landed here rather than in prompt 06**, because the home card and the timeline
  need thumbnails and there was no honest way to render them without the signed-URL path. Prompt 06
  adds upload, EXIF stripping and the gallery on top of it. The security shape is already right:
  read through the user client (RLS), sign with the service role, never emit a storage path.
- **Family invites activate on first portal render**, not in the auth callback: `activateFamilyInvites`
  matches `invited` links by email, sets `family_id`, flips them to `active`, and promotes the
  profile to `family` **only if they own no property** — a client whose sibling invited them stays a
  client and keeps their own billing.
- **Family exclusion is enforced three ways**: the nav omits Billing and Family, the pages call
  `notFound()` for family role (so a typed URL fails), and RLS returns nothing for
  `memberships`/`invoices` anyway. Any one of the three would do; all three is the point.
- `<img>` with an eslint-disable rather than `next/image` for photos: these are 1-hour signed URLs
  that change every request, so the image optimiser would cache-miss every time and re-fetch a
  private object through our own server.
- Photos for the whole timeline are fetched in **two round trips** (one RLS select, one batch of
  signed URLs), not one per visit.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Seeded client sees home/timeline/membership; family sees visits but no billing or family pages (nav and direct URL) | **Partly verified** — role branching, `notFound()` guards and the omitted queries are verified by reading the code and by compilation. Live confirmation with the seeded users is MANUAL-CHECKS #7. |
| Invite → email → signup → family sees the property's visits, end to end | **Deferred** — needs Supabase + Resend. MANUAL-CHECKS #7. |
| Cancel-request creates the staff-visible flag and confirms warmly | **Partly verified** — the action inserts into `cancel_requests` and emails staff; the success state is warm and shows the phone number. Live run deferred to MANUAL-CHECKS #7. |
| Usable at 200% zoom; keyboard navigable; AA contrast | **Partly verified** — no fixed heights on text containers, 19px base, 52–60px targets, `aria-current` on nav, native `<details>` for confirmations, global 4px amber focus ring. Actual 200%-zoom and screen-reader passes are MANUAL-CHECKS #8. |
| Build/lint/typecheck pass | **Verified** — build ✓ (23 routes), lint ✓, typecheck ✓. |

---

## Prompt 06 — Photo reports

**Built**

- `20260804000000_notifications.sql` — `notifications` (visit, dispatch event, profile, property,
  kind, channel `email|sms`, status `queued|sent|failed|skipped|dry_run`, recipient, provider id,
  error, payload, `dedupe_key` with a partial unique index, `sent_at`). Staff-only RLS.
- `lib/actions/photos.ts` — `uploadVisitPhotos` (staff-asserted): 15 MB and MIME limits, then every
  file is re-encoded through sharp to a 1600px display JPEG **and** a 400px `_thumb`, written to
  `{property_id}/{visit_id}/{uuid}.jpg`, with a `visit_photos` row per photo and `kind` of
  before/after/general. Plus `deleteVisitPhoto`, which removes the objects as well as the row.
- `lib/actions/visits.ts` — `startVisit`, `saveVisitNote`, `completeVisit` (marks done, then fires
  the report and reports back how many people got it), `skipVisit` (reason required, sends nothing),
  `resendVisitReport`.
- `lib/notifications/` — `log.ts` (`logNotification`, `alreadySent`), `recipients.ts`
  (`recipientsForProperty` = owner + **active** family links; `channelsFor` = the one place channel
  choice lives), `visit-report.ts` (the single entry point prompt 09 extends).
- `lib/email/templates/VisitReport.tsx` — "{Type} done at {address}", completed time, the
  client-visible note, and a big "See the photos" button to the visit URL. Family variant opens with
  "Here's today's report from {first name}'s place." **No attachments, no embedded images.**
- `components/admin/PhotoUploader.tsx` — camera-first (`capture="environment"`, `multiple`),
  before/after/general selector, optional caption, explicit "Uploading n… don't close the page"
  state.
- `components/admin/VisitFlowControls.tsx` + `/admin/visits/[id]` — start, add photos, note with
  per-visit-type quick-pick chips, Done (fires the report), or Skip behind a confirmation. The page
  also shows the property's driveway/access notes and the per-recipient "sent ✓" log with a resend
  button.
- `components/portal/PhotoGallery.tsx` + the portal visit page — before/after pairs side by side and
  labelled, singles full width, and a **CSS-only** (`:target`) full-screen lightbox with
  Previous/Next/Close.

**Decisions**

- **EXIF is stripped by re-encoding, not by an explicit scrub.** sharp drops all metadata unless you
  call `withMetadata()`, and `.rotate()` applies the orientation tag before it goes. I verified this
  locally against the exact production pipeline rather than assuming it (see criteria below).
- **The lightbox is `:target` CSS, not JavaScript.** It works with JS off, the browser Back button
  closes it, Previous/Next are anchors so they're keyboard-navigable for free, and it adds zero
  bytes of runtime.
- **The report fires from the server action, not a DB trigger** (as the prompt specifies) — a
  failure has to be visible to the person who just pressed Done. `completeVisit` returns the count
  of people reached, and says so plainly when a visit is marked done with no photos on it.
- **Idempotency is per person per channel** via `dedupe_key = visit_report:{visitId}:{profileId}:{channel}`,
  with a partial unique index behind it. A previous **failure** is retryable; a success or dry run
  is not.
- **`channelsFor()` is the only place channel selection lives**, so prompt 09 adds SMS there and in
  one branch of the delivery loop — no caller changes.
- HEIC: sharp's prebuilt binaries generally lack libheif, so an HEIC upload is caught and reported
  as *"couldn't be processed — try again, or take the photo as JPEG"* rather than failing silently.
  In practice mobile Safari hands `<input type="file" accept="image/*">` a JPEG. Flagged in
  MANUAL-CHECKS #9 to confirm on a real iPhone.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Staff uploads 3 photos → marks done → client + linked family each get the email → link opens the visit | **Deferred** — needs Supabase Storage + Resend. MANUAL-CHECKS #9. |
| A family user from a different property cannot open that visit URL | **Verified by construction** — `/portal/visits/[id]` selects the visit through the **user-scoped** client, so RLS returns nothing and the page 404s before any URL is signed. Live proof is MANUAL-CHECKS #7/#9. |
| **EXIF GPS is stripped from stored files** | **Verified** — ran the exact pipeline from `lib/actions/photos.ts` against a JPEG built with `withExif({ GPS: … })`: `BEFORE exif bytes: 230` → `AFTER exif bytes: 0`, resized 2400×1800 → 1600×1200. |
| Before/after pair renders side by side and labelled | **Verified** — `PhotoGallery` pairs `before[i]` with `after[i]` into a `sm:grid-cols-2` figure with "Before"/"After" headings; the seeded eavestrough visit has exactly that pair. Visual confirmation in MANUAL-CHECKS #9. |
| Build/lint/typecheck pass | **Verified** — build ✓, lint ✓, typecheck ✓. |

---

## Prompt 07 — Payments (Stripe + e-transfer)

**Built**

- `20260805000000_stripe.sql` — `stripe_refs` (our key → Stripe id, makes setup idempotent) and
  `stripe_events` (processed event ids, makes replays no-ops). Staff may read; **neither table has an
  insert or update policy** — only the service role writes them.
- `scripts/stripe-setup.ts` — idempotent: four Products (three tiers + "Add-on services") and a 13%
  Ontario HST tax rate (jurisdiction CA-ON, not inclusive), all recorded in `stripe_refs`. Warns if
  the account default currency is not CAD. Prints the `STRIPE_HST_TAX_RATE_ID` to set.
- `lib/billing/period.ts` — `periodLabel`, `previousPeriodLabel`, and `firstOfNextMonthUnix()`,
  which is the mechanical no-prepay guarantee.
- `lib/actions/billing.ts` —
  - `attachCardBilling`: Customer, a **per-membership monthly Price**, then a Subscription with
    `billing_cycle_anchor` = first of next month, `proration_behavior: none`, HST as a tax rate on
    the item. Then a Stripe-hosted **setup-mode Checkout** link, emailed to the member so the kid in
    Toronto can complete it.
  - `attachEtransferBilling`: no Stripe objects at all.
  - `resendSetupLink`, `openBillingPortal` (client-facing, RLS-scoped).
  - `generateEtransferInvoices`: one `sent` invoice per active e-transfer member per period,
    idempotent on (property, period), sweeping in any `done` add-on jobs as extra lines, with
    subtotal / HST / total all stored.
  - `markInvoicePaid` (fires the receipt), `voidInvoice`, `invoiceAddOnJob`.
- `lib/billing/receipts.ts` — `sendReceipt`, `notifyStaffPlain`, `getEtransferEmail` as plain server
  functions.
- `api/webhooks/stripe` — signature-verified, idempotent via `stripe_events`, handling
  `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated/deleted` and
  `checkout.session.completed`.
- Emails: `Receipt` (subtotal / HST / total, "Paid — {period}. Thank you.") and `PaymentFailed`
  ("no rush", update-card button, e-transfer address, phone number).
- Portal billing gained the "Update the card" button (Stripe billing portal), the card-saved
  confirmation, and e-transfer instructions with the address and "we mark it received within a day".
- `/admin/billing` — outstanding vs collected, card vs e-transfer counts, a flag for active members
  with no billing method, the generate-invoices button, and one-tap Mark paid / Void per row.

**Decisions**

- **Add-ons for card members become a pending invoice item, not an immediate charge.** The prompt
  said pick one and document it: a mid-month surprise debit is exactly what this business promises
  not to do, so the add-on rides the next monthly invoice. E-transfer add-ons are swept into the
  next generated invoice as a line.
- **`checkout.session.completed` is handled even though the prompt did not list it.** Without it the
  card collected by the setup link never becomes the customer's default payment method, and the
  subscription would have nothing to charge on the 1st. It sets both the customer default and the
  subscription default.
- **`customer.subscription.updated` only syncs cancellation.** `past_due` and `unpaid` deliberately
  do not touch membership status: never suspend service automatically, that is a phone call.
- **Receipt and staff-notify helpers live outside the `'use server'` module.** Every export of an
  actions file is a callable endpoint, and "send the receipt for this invoice id" should not be
  triggerable from a browser with a guessed id. They moved to `lib/billing/receipts.ts`.
- A failed webhook handler **deletes its `stripe_events` row** before returning 500, so Stripe's
  retry is not silently swallowed by the idempotency guard.
- No recurring price is created by the setup script — founding rates vary per member (Cottage Watch
  is a range), so prices are minted at attach time. All of them monthly.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Stripe test clock: card membership produces a paid invoice row + receipt; failed payment produces staff and client emails, no service change | **Deferred** — needs Stripe test keys. MANUAL-CHECKS #10. The no-service-change rule is verifiable by reading the webhook: no handler writes `memberships.status` except on canceled/deleted. |
| E-transfer month-generate + mark-paid works; ledger shows both rails uniformly | **Partly verified** — both rails write the same invoice shape (amount/tax/total/method) and `/admin/billing` renders them from one list. Live run deferred. |
| Add-on job to invoice on both rails | **Partly verified** — `invoiceAddOnJob` branches on billing method; the e-transfer branch is exercised by `generateEtransferInvoices`. Live run deferred. |
| **Grep/audit confirms no non-monthly price or prepay path** | **Verified** — `grep -rn "interval" src/ scripts/` returns exactly one code occurrence, `recurring: { interval: 'month' }`; every other hit is a comment. A search for year/week/day intervals and "annual" returns only the comment stating there is no annual shape. |
| **Invoices show subtotal, 13% HST line and correct total (Seasons: $145.00 + $18.85 = $163.85)** | **Verified** — ran the `breakdown()` arithmetic over the real prices: 145.00 + 18.85 = **163.85**, 199.00 + 25.87 = 224.87, 95.00 + 12.35 = 107.35, 135.00 + 17.55 = 152.55, handyman 75.00 + 9.75 = 84.75. Both rails store amount/tax/total and both the portal and admin render all three. |
| Family-role users still see no billing data anywhere | **Verified** — unchanged from prompt 05: no Billing tab, `notFound()` on `/portal/billing`, and RLS returns nothing on memberships or invoices for a family profile. |
| Build/lint/typecheck pass | **Verified** — build ✓, lint ✓, typecheck ✓. |

---

## Prompt 08 — Admin dashboard & field ops

**Built**

- **`/admin`** — the storm banner ("14 of 19 cleared") with a big *Open the route* button when an
  event is live, three counters (new leads / cancel requests / card payments owing), the cancel
  requests spelled out with an "I've called them" button, today's visits, and the **pilot gates
  widget**: members vs 18 and vs 25, Seasons+ attach vs 40%, missed visits vs zero, cancellations vs
  2, hand-counted Google reviews vs 12, route capacity — each green/amber/red (`lib/gates.ts`).
- **`/admin/members`** — every property in route order with owner, tier, price, status and billing
  method. **`/admin/members/[id]`** — one-tap `tel:`/`sms:`/`mailto:`, editable route order,
  editable driveway/lawn/access notes, membership tier/price/status editing, the two billing
  attach buttons, resend-setup-link, family links, recent visits, invoices and add-on jobs.
- **`/admin/visits`** — bulk booking ("Leaf cleanup / All home members / Oct 26"), idempotent per
  (property, type, date), plus the schedule grouped by day with 64px rows straight into the truck
  flow.
- **`/admin/dispatch`** — running storms with live progress, the New dispatch form, and past storms.
  **`/admin/dispatch/[id]`** — one card per stop **in `route_order`**, driveway and access notes,
  a 60px `Navigate` button (Google Maps directions), `Run this stop`, skipped stops flagged in red
  with their reason, and *Close the storm* once every stop is settled.
- **`/admin/add-ons`** — log a job with amounts prefilled from `lib/constants` ($75/hr with the
  one-hour minimum, the four junk load prices, lights from $650), status flow
  requested → scheduled → done → **Invoice it**, and the playbook capacity warning past 5 handyman
  hours or 2 junk runs in seven days.
- Actions: `lib/actions/dispatch.ts` (`createDispatch`, `closeDispatch`, `setRouteOrder`),
  `lib/actions/schedule.ts` (`bulkCreateVisits`, `createVisit`, `updatePropertyNotes`,
  `updateMembership`, `resolveCancelRequest`), `lib/actions/addons.ts`.
- Admin nav now carries all seven destinations with the new-leads badge.

**Decisions**

- **Dispatch covers home tiers only.** Cottage Watch properties aren't on the plow route unless
  they've bought the winter-driveway add-on, so `createDispatch` filters to `seasons`/`seasons_plus`
  and `type = 'home'`. A cottage driveway is booked as a one-off visit instead.
- **`notifyDispatchStarted(eventId)` exists and is called**, but its body is a documented no-op
  until prompt 09 — it logs rather than pretending a message went out. The GM texts by hand in the
  interim, which is the plan `prompts/README.md` already assumes.
- **Bulk creation is idempotent**, checking for an existing visit of the same type and timestamp
  before inserting. Pressing the button twice on a bad signal must not double-book the route.
- Visits are scheduled at 14:00 UTC (≈9am Toronto) rather than midnight, so a day's work sorts
  sensibly and never lands on the wrong side of a date boundary.
- The truck flow itself (start → photos → chips → done) was built in prompt 06; prompt 08 wraps the
  route, the schedule and the property context around it rather than rebuilding it.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Phone-width walkthrough: create dispatch → open route → complete a stop with 2 photos + chip note → client gets the report; ≤ ~30 seconds | **Deferred** — needs a live stack and a phone. MANUAL-CHECKS #11 walks it with a stopwatch. Tap count is verifiable now: Start (1) → camera (2) → chip (3) → Done (4), which is the four taps the prompt asked for. |
| Bulk-create generates the right set; skip requires a reason and sends nothing | **Partly verified** — `skipVisit` rejects a reason under three characters and has no notification call in its body at all; `sendVisitReport` additionally returns early unless `status === 'done'`. Bulk filtering by tier/type is verified by reading the query; live counts deferred. |
| Gates widget reflects seeded data; route order reorders the dispatch screen | **Deferred** — needs the seed. MANUAL-CHECKS #11. The route screen sorts by `route_order` with unnumbered properties last. |
| Non-staff redirected from every /admin URL | **Verified by construction** — every admin page calls `requireStaff()`, and it lives in the shared `(admin)/admin/layout.tsx` too, so a new page can't forget it. Middleware bounces signed-out users first. Live check in MANUAL-CHECKS #3. |
| Build/lint/typecheck pass | **Verified** — build ✓ (30 routes), lint ✓, typecheck ✓. |

---

## Prompt 09 — SMS & notification campaigns

**Built**

- `20260806000000_sms.sql` — `profiles.sms_opt_out` and an `inbound_messages` table (staff-only RLS,
  unique on the Twilio message sid so a redelivery can't duplicate a reply).
- `lib/sms/send.ts` — the single SMS exit point. `smsDryRun()` defaults to **on** outside production
  and whenever Twilio credentials are absent; a dry run logs the exact payload and reports
  `dryRun: true` rather than pretending. `toE164()` normalises "705-555-0123" → "+17055550123".
- **`channelsFor()` extended, and nothing else changed.** Preference first (`text` → SMS,
  `email` → email), then the hard fallback: no email ⇒ SMS, no mobile ⇒ email. `sms_opt_out` is
  absolute and checked here, so no call site can forget it. `contact_pref: 'phone'` still gets the
  written record, on whichever channel exists.
- `lib/notifications/messages.ts` — all SMS copy in one file: dispatch announcement, visit report,
  payment nudge, and the three campaign asks.
- **Dispatch announcement** — `notifyDispatchStarted(eventId)` is now real: **owner only** (a
  "we're on our way" text to a daughter in Toronto is noise; she gets the photo afterwards), once
  per person per storm via dedupe key `dispatch_started:{eventId}:{profileId}:{channel}`, SMS or
  email per preference.
- **Visit report SMS** — an `sms` branch in `sendVisitReport` alongside the email one: "Done at
  {address} — {note} Photos: {visit url}". The visit URL is short by construction (`/portal/visits/{id}`)
  and magic-link login makes it work from a text.
- **Payment nudges** — `sendPaymentNudge(invoiceId)`, staff-triggered from a button that only
  appears on **sent e-transfer** invoices. One per invoice, ever (dedupe key), never automatic.
- **Campaigns** — `/admin/campaigns` with the three asks, per-member checkboxes **defaulted off**,
  an eligible-vs-sent count, and the review link + hand-counted review total as settings. Eligibility
  (≥3 completed visits for the review ask) is enforced when the list is built **and again inside
  `sendCampaign`**, so a stale page or a forged post can't jump the queue.
- **Notification log** on the same page, filterable by channel and status, plus a Replies list.
- `api/webhooks/twilio` — signature-verified with `twilio.validateRequest`; STOP/UNSUBSCRIBE/CANCEL/
  END/QUIT set `sms_opt_out`, START/UNSTOP/YES clear it, every message is logged and forwarded to
  staff, and the response is **empty TwiML** — nothing is ever auto-replied to.
- A prominent banner on `/admin/campaigns` states whether SMS is live or dry-run, so nobody has to
  guess which mode they're in.

**Decisions**

- **Dry run is the default, and it is loud.** `SMS_DRY_RUN` unset means "only production sends".
  Dry runs are logged to `notifications` with status `dry_run` — a distinct value from `sent`, so
  the log never overstates what happened.
- **The dispatch announcement goes to owners only.** Family links exist to receive proof after the
  fact; the brief's "text that replaces the worry" is the photo, not the dispatch notice.
- **Campaign sends are one-shot per member per campaign**, keyed `campaign:{id}:{profileId}` with a
  partial unique index behind it. The review ask cannot be sent to the same member twice even if
  two staff press the button at once.
- **The review ask refuses to send with no review link configured** rather than texting a bare
  sentence with nothing to click.
- The Twilio webhook validates against `NEXT_PUBLIC_SITE_URL` rather than `request.url`, because a
  proxy can rewrite the host and silently break signature validation.

**A2P prerequisite — not faked**

A Canadian **705** number with A2P 10DLC registration completed is required before
`SMS_DRY_RUN=false` means anything. Steps are in `docs/runbook.md` and MANUAL-CHECKS #12. Until
that clears, the GM texts by hand and the app logs dry runs.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Dry run: dispatch announce + visit report produce correct logged payloads across the pref/fallback matrix | **Partly verified** — the matrix is implemented in one function and unit-tested in prompt 10 (`channelsFor`: email-only, SMS-only, both + each preference, opt-out). End-to-end dry-run log inspection needs the seeded stack — MANUAL-CHECKS #12. |
| Live test against a Twilio number: report SMS delivers, reply forwards, STOP opts out | **Deferred** — needs a registered 705 number. MANUAL-CHECKS #12. |
| Campaign send is idempotent per member; ≥3-visit eligibility enforced | **Verified by construction** — `alreadySent(dedupe_key)` plus a partial unique index on `notifications.dedupe_key`; eligibility is re-checked inside `sendCampaign`, not just in the UI. Live run deferred. |
| No notification path sends to `sms_opt_out` profiles | **Verified by construction** — `sms_opt_out` is consulted in `channelsFor()`, which every sender (visit report, dispatch, campaigns) goes through; `sendPaymentNudge` checks it a second time directly. |
| Build/lint/typecheck pass | **Verified** — build ✓, lint ✓, typecheck ✓. |

---

## Prompt 10 — Hardening, audit, launch

**Built**

- **Vitest** (`vitest.config.ts`, `server-only` aliased to a stub) with **40 unit tests, all
  passing**: money/HST helpers, the Zod lead schemas, `channelsFor()`'s full preference/fallback/
  opt-out matrix, `safeNextPath` open-redirect cases, the billing-period anchor, the rate limiter,
  and the visit-label mapping.
- **Playwright** (`playwright.config.ts`), two projects — Desktop Chrome and **iPhone 13 / WebKit** —
  running against the production build:
  - `tests/e2e/public.spec.ts` — 7 public routes render with one `h1` and a visible `tel:` link,
    the phone button is in the viewport on a phone, every displayed `$…/month` is followed by
    "+ HST", no prepay language, the pesticide line, the FAQ accordion, tier preselection, form
    validation, the parents' block reveal, signed-out redirects, the 404 and expired-link pages, the
    health route, robots/sitemap, LocalBusiness JSON-LD, security headers, and **no secret in any
    client bundle**.
  - `tests/e2e/a11y.spec.ts` — axe (`wcag2a/2aa/21a/21aa`) on 8 routes, plus 19px body text and
    WCAG 1.4.10 reflow at 320px.
  - `tests/e2e/money-paths.spec.ts` — the seeded-stack paths, self-skipping unless `E2E_LIVE=1`.
- `scripts/audit-invariants.mjs` + `npm run audit:invariants` — fails the build on a non-monthly
  Stripe interval, a prepay path, `SUPABASE_SERVICE_ROLE_KEY` read outside `lib/supabase/admin.ts`,
  or `getPublicUrl(` anywhere; warns loudly while the placeholder phone number is still in place.
- **Security headers** in `next.config.mjs` (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy,
  Permissions-Policy), asserted by a test.
- `/api/health` (also reports which integrations are configured), on-brand **404** with the phone
  number, **LocalBusiness JSON-LD** on the home page (area served, 7am–9pm hours, the three tiers as
  monthly offers with `valueAddedTaxIncluded: false`).
- **GitHub Actions** workflow: lint → typecheck → unit → build → Playwright (chromium + webkit) →
  invariant audit, with the HTML report uploaded.
- `docs/security-checklist.md` (full RLS matrix, the two documented CSP deviations, open items) and
  `docs/runbook.md` (deploy, dispatch, resend a report, mark an e-transfer paid, the three most
  likely failures, the seasonal calendar).

**Three real defects found and fixed**

1. **`upgrade-insecure-requests` broke Safari.** WebKit applies it to `127.0.0.1` too, so it upgraded
   our own script chunks to https, the TLS handshake failed, and the page never hydrated — every
   form silently stopped working. Chromium exempts localhost, so a Chrome-only suite would never
   have seen it, and this audience is largely on Safari. Now emitted only when
   `NEXT_PUBLIC_SITE_URL` is https; HSTS covers production regardless.
2. **Three AA contrast failures**, caught by axe:
   - White on brand amber `#b0722a` is **3.97:1**, under the 4.5:1 floor — on every button, badge
     and card header. Added `amber-deep #9a621f` (5.07:1) for surfaces that carry text; `#b0722a`
     stays the accent for borders, glyphs and focus rings. `#9a621f` was already the original site's
     hover shade, so nothing new was invented.
   - `slate #66727c` on the amber-lt panels is **4.47:1**. Darkened to `#616d77` (4.81:1 on
     amber-lt, 5.17:1 on the page background).
   - `text-white/90` on the amber card header is 4.44:1 → full white.
   CLAUDE.md warned about amber-on-white; the failure was actually white-on-amber, which is the
   inverse and far more common in the UI.
3. **Horizontal overflow at 320px** (WCAG 1.4.10 reflow): the header's logo, phone button and menu
   button were all `shrink-0`, pushing the row to 385px. The lockup now gives way first — the phone
   number and the menu never leave the screen.

**Decisions**

- **Two browser engines, not one.** The extra CI minutes bought the Safari CSP bug, which was a
  total functional failure for the primary audience's browser.
- **The a11y bar is "zero critical or serious", enforced by a test**, not a one-off audit — colour
  regressions are easy to reintroduce.
- **`E2E_LIVE` gating rather than skipping quietly.** The money-path suite reports as *skipped* with
  a message naming what to set, so nobody reads a green run as "payments are tested".
- The invariant audit **warns** rather than fails on the placeholder phone number: failing CI on it
  would mean the repo can't be green until launch day, and a loud warning on every run plus a
  runbook entry is the honest trade.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Full Playwright suite green in CI (GitHub Action on push) | **Verified locally** — `69 passed, 9 skipped` across Desktop Chrome and iPhone/WebKit; unit `40 passed`. The workflow runs the same commands. First actual CI run is **deferred** until the repo has a remote (MANUAL-CHECKS #13). |
| Security checklist complete with zero open highs | **Partly verified** — `docs/security-checklist.md` is written with every control and its evidence. Five items are marked PENDING because they need a live service (RLS matrix, webhook replay, signed-URL expiry, phone number, Resend domain). No **high** is open in code. |
| axe zero critical/serious | **Verified** — 8 routes × 2 engines, zero critical or serious, after fixing the three contrast defects above. |
| Lighthouse mobile on `/`: ≥90 performance, ≥95 a11y/SEO | **Deferred** — MANUAL-CHECKS #5. Structurally favourable: `/` is static, ships ~106 kB first-load JS and no page JS of its own, no web fonts, no third-party scripts, one inlined SVG lockup. |
| Real end-to-end dress rehearsal in production with a test member, screenshots | **Deferred** — needs the production stack. MANUAL-CHECKS #14 scripts it end to end using Tim's own cottage as the first Cottage Watch member. |
| `grep -ri "555-0123" src/` returns nothing | **Not yet — and correctly so.** One hit, in `src/lib/constants.ts`, which is the single source of truth the prompt asked for. `npm run audit:invariants` proves it appears nowhere else and warns on every run until it is replaced. This is the last thing to change before launch. |
| Build/lint/typecheck pass | **Verified** — build ✓, lint ✓, typecheck ✓, unit ✓, e2e ✓. |

---

## Prompt 11 — Size-band pricing retrofit

**Built**

- `SIZE_BANDS` + `bandAdderCents()` + `getSizeBand()` in `src/lib/constants.ts` — standard $0,
  large +$25/mo, estate +$50/mo, each with the plain-language definition the GM reads on the
  picker. The marketing footnote is one `COPY.sizeBandFootnote` constant; it appears exactly once
  in `src/` and is rendered, never retyped.
- Migration `20260807000000_size_bands.sql`: `properties.size_band text not null default 'standard'`
  with a check constraint and a column comment. Existing rows read `standard`, so no price moves.
- `SizeBandChoice` — a radio group wearing full-width 64px buttons, because it is used on a phone
  with gloves half-off. Shared by the convert flow and the member page.
- Convert flow: band picker between tier and price, **hidden for Cottage Watch**; the monthly price
  prefills to tier base + band adder and recomputes when either changes, still editable.
  `size_band` is Zod-validated server-side (defaults to `standard` when the picker is absent) and
  stored on the property row.
- Member detail: the band sits with the property notes and edits via `updatePropertySizeBand`,
  which touches `size_band` only and reports "Band updated. The membership price didn't change —
  edit it deliberately if it should."
- Marketing: the footnote under the tier cards on `/`, and on `/memberships` an expanded panel —
  the three bands, the flat adders through the shared `+ HST` formatter, and the promise that the
  band is set once by the free quote. One new FAQ, "What if my driveway or lawn is bigger than
  average?"
- Seed: Doug's long-driveway corner lot is now `size_band: 'large'` at $170 (145 + 25), so the
  admin screens and his seeded invoices render real band data.

**Decisions**

- **The adder lives in `monthly_price_cents`, not in a calculation.** The column records *why* the
  price is what it is; the price itself is the number staff agreed to. That keeps the founding-rate
  promise intact and means Stripe still sees one monthly number per member — no catalog price, no
  line item, no subscription change.
- **Editing a band never reprices.** A band edit is almost always a data correction, and a silent
  mid-season repricing would break the one thing the whole business is sold on.
- **Types were hand-patched, and it is logged.** No project is linked, so `size_band` was added to
  `src/types/database.types.ts` by hand as a temporary measure; MANUAL-CHECKS #15 carries the
  `supabase gen types` command that replaces it.

**Acceptance criteria**

| Criterion | Status |
|---|---|
| Seasons + Large prefills $170; back to Standard reprices to $145; property saves `size_band = 'large'` | **Verified in code** — `prefillDollars()` is tier base + `bandAdderCents()`; the action writes the parsed band. Live click-through is MANUAL-CHECKS #15. |
| Cottage Watch convert flow shows no band field | **Verified** — the picker is not rendered for `cottage_watch`, and the action forces `standard`. |
| Member detail shows and edits the band without changing `monthly_price_cents` | **Verified** — `updatePropertySizeBand` updates one column. |
| Footnote on `/` and `/memberships` from one `COPY` constant | **Verified** — `grep -rn "Prices are for a standard city lot" src/` → 1 hit, in `constants.ts`. |
| Migration applies cleanly; existing rows read `standard`; seed runs end to end | **Deferred** — needs a linked project. MANUAL-CHECKS #15. |
| `npm run audit:invariants` passes; no non-monthly Stripe price | **Verified** — invariants hold (the pre-existing placeholder-phone warning is unchanged). |
| Build/lint/typecheck pass | **Verified** — build ✓, lint ✓, typecheck ✓, unit `40 passed`. |
