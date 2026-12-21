# MANUAL-CHECKS

Everything the offline build could not verify itself. Work top to bottom once the services are
linked. Each item says exactly what to run and what "good" looks like.

**Prerequisites for most of this list**

```bash
cp .env.example .env.local     # then fill in real values
npm i -g supabase              # Supabase CLI is not currently on PATH
supabase link --project-ref <ref>
supabase db push
npm run seed
npm run dev
```

---

## 1. Visual smoke test of the scaffold (prompt 01)

```bash
npm run dev
```

- `/` — header shows the horizontal lockup and an amber phone button at every width; footer shows
  "Insured · Police-checked · Billed monthly, never a season ahead".
- `/portal`, `/admin` — placeholder pages render inside their own shells.
- Body copy is Georgia at 19px on the warm `#fdfcfa` background.

---

## 2. Migrations apply to a fresh project + seed runs (prompt 02)

```bash
supabase link --project-ref <ref>
supabase db push
npm run seed
```

Expect: three migrations apply with no error; seed prints `✓` for 5 users, 3 properties,
3 memberships, 1 family link, 1 dispatch event, 6 visits, 5 invoices, 2 leads.

Then **replace the hand-authored types**:

```bash
supabase gen types typescript --project-id <ref> > src/types/database.types.ts
npm run typecheck
```

If typecheck fails afterwards, the migrations and the hand-authored file have drifted — the CLI
output is the truth; fix the code, not the generated file.

## 3. Magic-link login and role routing (prompt 02)

1. `npm run dev`, open `/login`, enter `SEED_STAFF_EMAIL`. Expect the "Check your email" page.
2. Open the emailed link → you should land on **`/admin`**, not `/portal`.
3. Repeat with `margaret.k@example.com` → lands on **`/portal`**.
4. While signed in as Margaret, open `/admin` directly → redirected to `/portal`.
5. Sign out, open `/portal` directly → redirected to `/login?next=%2Fportal`.
6. Click a used sign-in link a second time → the on-brand "That sign-in link didn't work" page,
   with the phone number.

## 3a. Staff sign-in and the allowlist (2026-12-20, prompts/14-staff-sign-in.md)

One-time setup in the Supabase dashboard:

- Authentication → Email Templates → **Magic Link**: add the code to the body, e.g.
  `Your Property Companion sign-in code is {{ .Token }}`. Keep the `{{ .ConfirmationURL }}` link;
  either one works.
- Authentication → Sign In / Providers → Email: **Confirm email** stays ON.
- `supabase db push` to apply `20261220000000_staff_allowlist.sql`.

Then check:

1. `/admin` signed out → lands on `/staff` (email and password), not the member page.
2. `/staff/code`, enter an address NOT on the list → "Check your email" screen, no email arrives.
3. `/staff/code`, enter an allowlisted address → email arrives with a code. Enter it → `/staff/password`.
4. Choose a password → lands on `/admin`. No Billing tab; `/admin/billing` bounces to `/admin`.
5. Sign out, sign in at `/staff` with the email and password → `/admin`.
6. Wrong password → "That email and password don't match."
7. Sign in as a client (magic link), open `/admin` → bounced to `/portal`.
8. SQL editor: `update profiles set role = 'staff' where email = 'margaret.k@example.com';` → must fail
   with "staff role is limited to the staff allowlist".
9. SQL editor: delete one address from `staff_allowlist` → that person's `/admin` bounces on the next
   click. Re-insert it and they get back in with a fresh code.

## 4. RLS matrix (prompt 02; re-run in full for prompt 10)

Run each as the given user with an anon-key client (`supabase-js` in a scratch script, or the
SQL editor with `set local role`). Record results in `docs/security-checklist.md`.

| Actor | Query | Expected |
|---|---|---|
| anon | `from('leads').select('*')` | permission denied (no grant) |
| anon | `from('visits').select('*')` | permission denied |
| client A (Margaret) | `from('visits').select('*')` | only her property's visits |
| client A | `from('visits').select('*').eq('property_id', <Doug's id>)` | 0 rows |
| client A | `from('invoices').select('*')` | only her invoices |
| family (Sarah) | `from('visits').select('*')` | only Margaret's visits |
| family (Sarah) | `from('invoices').select('*')` | **0 rows** |
| family (Sarah) | `from('memberships').select('*')` | **0 rows** |
| family (Sarah) | `from('add_on_jobs').select('*')` | **0 rows** |
| staff | any table | all rows |
| any non-staff | `storage.from('visit-photos').download(path)` | denied — bucket has no policies |

## 5. Lighthouse + axe on the marketing site (prompt 03; gate for prompt 10)

```bash
npm run build && npm run start
npx lighthouse http://localhost:3000/ --preset=desktop --view
npx lighthouse http://localhost:3000/ --form-factor=mobile --view
```

Targets: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95 on mobile. Then run axe on all seven public
routes and expect zero critical/serious.

Also eyeball at 200% zoom and 320px width: the header phone button must stay visible without
scrolling on every page.

## 6. Booking flow end to end (prompt 04)

Needs Supabase + `RESEND_API_KEY` in `.env.local`.

1. `/reserve?tier=seasons_plus` → the "What do you need?" select is preselected to **Seasons+**.
2. Choose *A membership for my parents' home* → the parents' address block appears.
3. Submit with a bad phone (`123`) → inline error, **no row in `leads`**.
4. Submit properly → warm success state; a row appears in `leads`; a
   `New founding-spot request — …` email arrives at `STAFF_NOTIFY_EMAIL` with a tappable number.
5. Submit six times in ten minutes from one IP → the sixth is rate-limited.
6. `/admin/leads` → the lead is at the top, chip reads NEW, badge in the nav shows the count.
7. Expand it → **Won — make them a member** → adjust the price → create. Check in Supabase:
   a `profiles` row, a `properties` row, and a `memberships` row with `status = 'pending'` and
   **no** `stripe_subscription_id`.
8. Turn on waitlist mode → reload `/reserve` **without redeploying**: heading becomes
   "Join the spring waitlist", button becomes "Put me on the spring list", and a new lead is stored
   with `service_interest = 'waitlist:…'`.
9. `/contact` → send a message → it lands in `leads` with `service_interest = 'contact'` and no
   address.

## 7. Portal, roles and family sharing (prompt 05)

Sign in as each seeded user in turn.

- **Margaret** (`margaret.k@example.com`, client): `/portal` greets her by first name, shows the
  December 14 snow visit with a thumbnail, the Seasons+ card with the founding badge and
  "$199/month + HST". `/portal/visits` groups by month. `/portal/billing` lists five invoices with
  the HST line. `/portal/family` lists Sarah as active.
- **Sarah** (`sarah.k.toronto@example.com`, family): nav shows **Home, Visits, Help only**. Typing
  `/portal/billing` and `/portal/family` must both 404. She sees Margaret's visits and photos.
- **Doug** (`doug.leblanc@example.com`): must **not** see Margaret's visits anywhere, and
  `/portal/visits/<margaret-visit-id>` must 404.
- Invite flow: as Margaret, invite a fresh email → check the invite email arrives → sign in with it
  → land on `/portal` seeing Margaret's property → confirm `family_links.status = 'active'` and the
  new profile's role is `family`.
- Cancel: as Doug, press "Ask us to stop" → warm confirmation, a row in `cancel_requests` with
  `status = 'open'`, and a staff email.

## 8. Accessibility passes (prompts 05 and 10)

- Browser zoom to 200% on `/portal`, `/portal/visits/[id]` and `/reserve` — nothing clipped, the
  bottom tab bar still reachable, no horizontal scrolling.
- Keyboard only: tab through `/reserve` and `/portal/family` including the revoke confirmation.
- iOS VoiceOver on portal home and a visit page.
- Confirm 19px+ body everywhere and AA contrast, especially amber on white (amber is for buttons and
  accents; body text is navy or ink).

## 9. Photo pipeline and the report email (prompt 06)

1. Sign in as staff, open `/admin/visits/<id>` for a seeded scheduled visit.
2. Press **Start**, then add three photos from a phone. Confirm the pending state appears and the
   photos land.
3. Confirm in Supabase Storage that each photo has a `…_thumb.jpg` sibling and the long edge is
   1600px.
4. **On a real iPhone**, check that `accept="image/*" capture="environment"` hands us JPEG rather
   than HEIC. If HEIC does arrive, the upload reports it plainly — decide then whether to add
   libheif support.
5. Press **Done — send the report**. Expect the confirmation to name how many people were reached.
6. Check Margaret's inbox **and** Sarah's: two emails, Sarah's opening with "Here's today's report
   from Margaret's place." Neither contains an image attachment or a hotlinked photo.
7. Tap "See the photos" → sign in → the visit page shows the photos.
8. Open the seeded eavestrough visit: the before/after pair renders side by side and labelled.
9. Tap a photo → the CSS lightbox opens full screen; Previous/Next work; the browser Back button
   closes it.
10. As Doug, open Margaret's visit URL directly → 404.
11. Copy a signed photo URL, wait an hour, reload → it must be dead.

## 10. Payments, both rails (prompt 07)

Needs Stripe **test** keys and `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

```bash
npm run stripe:setup        # then copy STRIPE_HST_TAX_RATE_ID into .env.local
```

**Card rail**

1. `/admin/billing`, open a member, attach card billing. Confirm in Stripe: one Product per tier, a
   new Price with a monthly recurring interval, and a Subscription whose billing cycle anchor is the
   **1st of next month** with the 13% HST rate on the item.
2. Complete the emailed setup link with `4242 4242 4242 4242`. Confirm the customer's default
   payment method gets set — that is the `checkout.session.completed` handler doing its job.
3. Advance a Stripe **test clock** past the anchor, or trigger an invoice by hand. Expect an
   `invoices` row with status paid, the HST in `tax_cents`, and a receipt email whose total matches
   Stripe's.
4. Force a decline with `4000 0000 0000 0341`. Expect a staff email, a warm client email, and
   **`memberships.status` unchanged** — check that explicitly.
5. Replay any event from the Stripe CLI. The second delivery must be a no-op.

**E-transfer rail**

6. `/admin/billing`, press *Generate this month's e-transfer invoices* twice. The second run must
   report that the invoices already existed.
7. Confirm a Seasons e-transfer member's invoice reads **$145.00 + $18.85 HST = $163.85**.
8. Mark it paid. The member gets the receipt and the portal shows Paid.

**Add-ons**

9. Log an add-on for a card member, press "Invoice it", and confirm a **pending invoice item** on the
   customer rather than a separate charge. It should appear on the next monthly invoice.
10. Log one for an e-transfer member, generate the month, and confirm it appears as an extra line.

## 11. The truck flow, on a phone (prompt 08)

Do this at 390px width, one-handed, with a stopwatch.

1. `/admin/dispatch` → New dispatch, "9 cm overnight" → Start the route.
2. Confirm a snow visit exists for **every active home member** and none for the cottage.
3. The route lists stops in `route_order`. Change one member's route order on their member page and
   reload — the order must change.
4. Open stop 1: driveway and access notes are visible without scrolling past the buttons.
5. Time it: **Start → camera → two photos → a quick-pick chip → Done**. Target ≈30 seconds of
   interaction, four taps plus the photos.
6. The client and any active family link get the report email.
7. Skip stop 2 with a reason. Confirm: the stop shows red with the reason, **no email or SMS was
   sent**, and `notifications` has no row for it.
8. Finish every stop → *Close the storm* appears → press it → `/admin` no longer shows a live storm.
9. Check the gates widget against the seed: 3 members, 1 Seasons+ (33% attach, amber), 0 missed,
   0 cancellations.
10. Sign in as Margaret and try `/admin`, `/admin/billing`, `/admin/dispatch` — all must bounce to
    `/portal`.

## 12. SMS, replies and campaigns (prompt 09)

**Before anything can send for real:** buy a Canadian **705** number in Twilio, complete A2P 10DLC
brand + campaign registration, and point the number's inbound webhook at
`https://<domain>/api/webhooks/twilio`. Until that clears, leave `SMS_DRY_RUN=true`.

**Dry run first** (`SMS_DRY_RUN=true`)

1. Run a dispatch. Watch the server log for `[sms:dry-run]` lines and confirm `notifications` rows
   with status `dry_run`, one per owner, none for family members.
2. Set one seeded client's `contact_pref` to `text` and blank their email → the report should resolve
   to SMS. Blank the phone instead → it should fall back to email. Set `sms_opt_out = true` → they
   must get **nothing** on SMS.
3. Press the storm button twice. The second press must add no new notification rows.

**Live** (`SMS_DRY_RUN=false`, real number)

4. Mark a visit done → the report SMS arrives with a working `/portal/visits/{id}` link.
5. Text back "thank you" → it appears under Replies on `/admin/campaigns` and a staff email arrives.
   Nothing is auto-replied.
6. Text **STOP** → `profiles.sms_opt_out` becomes true, Twilio confirms the opt-out, and the next
   report sends nothing on SMS. Text **START** → it clears.
7. Point the webhook at the wrong URL and confirm signature validation returns 403.

**Campaigns**

8. `/admin/campaigns` → the review ask lists only members with 3+ completed visits; everyone else
   shows a reason and is un-tickable.
9. Clear the Google review link → the review campaign refuses to send and says why.
10. Send to one member, then try again → reports "already had this one" and sends nothing.

## 13. CI (prompt 10)

The workflow at `.github/workflows/ci.yml` has never run — this repo has no remote yet.

```bash
git remote add origin git@github.com:<you>/propertycompanion.git
git push -u origin main
```

Then check the Actions tab: lint → typecheck → unit → build → Playwright (chromium + webkit) →
invariant audit. Expect the same numbers as locally: **40 unit, 69 e2e passed, 9 skipped**.

## 14. Production dress rehearsal (prompt 10 — the launch gate)

Do this on the production stack with a real member before taking a paying one. Tim's own cottage on
St. Joseph Island is the first Cottage Watch member — use it. Screenshot each step.

1. **Reserve** — submit `/reserve` from a phone as yourself. Confirm the lead email arrives.
2. **Convert** — `/admin/leads` → Won → create the member at the real price.
3. **Attach billing** — card. Complete the emailed setup link with a real card.
4. **Visit** — create a `cottage_check` visit, run the truck flow, upload two real photos.
5. **Report** — confirm the email (and SMS, if live) arrives, the link opens the visit, and the
   photos render. Check EXIF is gone with `exiftool` on the downloaded file.
6. **Family** — invite a second address, accept it, confirm they see the visit and **not** billing.
7. **Invoice** — wait for the 1st, or use a Stripe test clock in the test environment. Confirm the
   subtotal, the 13% HST line and the total, and that the receipt matches Stripe to the cent.
8. **Cancel** — press the cancel button, confirm the staff alert, then reinstate.
9. Run Lighthouse mobile on the production URL and record the numbers.
10. Replace the placeholder phone number, redeploy, and confirm `npm run audit:invariants` is clean.

---

## 15. Size bands (prompt 11)

The `size_band` column was added offline, so `src/types/database.types.ts` was **hand-patched** for
it (`properties.size_band: string`). Once a project is linked, regenerate rather than trust the patch:

```bash
supabase db push                                    # applies 20260807000000_size_bands.sql
supabase gen types typescript --project-id <ref> > src/types/database.types.ts
npm run typecheck
```

Then check, in the app:

- Existing property rows all read `standard` — nobody's monthly price moved.
- `/admin/leads` → convert a lead as **Seasons + Large**: the price prefills **$170**; switching back
  to Standard reprints **$145**; the saved property carries `size_band = 'large'`.
- Converting to **Cottage Watch** shows no band picker at all.
- `/admin/members/<id>` shows the band and edits it. Changing it says "the membership price didn't
  change" and `monthly_price_cents` is untouched in the DB.
- `/` and `/memberships` both show the size-band footnote; no Stripe price or line item was created.
