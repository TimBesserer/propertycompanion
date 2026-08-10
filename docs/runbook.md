# Runbook

For Tim at a desk in Guelph and the GM with a phone in a truck. Everything here is a thing that will
actually happen during the season.

**Who to call:** Tim. Software, billing, anything on a screen. If a member is upset and it's after
9pm, phone them anyway — that has never once made it worse.

---

## Deploy

### One-time setup

```bash
# 1. Supabase
npm i -g supabase
supabase login
supabase link --project-ref <project-ref>
supabase db push
npm run seed                      # demo data — skip on production

# 2. Types (replaces the hand-authored file)
supabase gen types typescript --project-id <project-ref> > src/types/database.types.ts
npm run typecheck

# 3. Stripe
npm run stripe:setup              # prints STRIPE_HST_TAX_RATE_ID — put it in the env
stripe listen --forward-to localhost:3000/api/webhooks/stripe     # local only

# 4. Vercel
npx vercel link
npx vercel env add NEXT_PUBLIC_SITE_URL production
# …repeat for every variable in .env.example
npx vercel --prod
```

### Supabase, production

- **Storage:** confirm `visit-photos` shows **Private**. If it is public, stop and fix it before
  anything else.
- **Auth → Email templates:** rewrite the magic-link email in our voice. It is a client touchpoint —
  a senior sees it before they ever see the portal. Big button, plain sentence, our phone number.
- **Auth → URL configuration:** site URL and redirect allow-list must include the production domain
  and `https://<domain>/auth/callback`.

### Stripe, live mode

```bash
STRIPE_SECRET_KEY=sk_live_… npm run stripe:setup
```

Then: Developers → Webhooks → add `https://<domain>/api/webhooks/stripe` listening for
`invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`,
`customer.subscription.deleted`, `checkout.session.completed`. Copy the signing secret into
`STRIPE_WEBHOOK_SECRET`. Confirm the account currency is **CAD**.

### Resend

Verify the sending domain (SPF + DKIM + a DMARC record). **This matters more than anything else on
this page** — the product is a photo report arriving. Send yourself a visit report and check it
lands in the inbox, not promotions or spam.

### Twilio (only when SMS goes live)

1. The business number is **(249) 493-4131** (`+12494934131`) — a Twilio number, voice + SMS
   capable. It is the number on the website, the number texts come from, and the number members
   call back. See the next section for the voice side.
2. Complete A2P 10DLC brand and campaign registration. Allow days, not hours.
3. Point the number's inbound webhook at `https://<domain>/api/webhooks/twilio`.
4. Only then set `SMS_DRY_RUN=false` in production. Leave it `true` in preview, always.

### Twilio voice — the call-back number

A member gets a text from the Twilio number and calls it back. That is not a hypothetical; it is what
a senior does. An unanswered or dead number on the end of our own text undoes the trust the photo
report just built. **Configure voice before the first live text goes out.**

The number does not answer calls itself — it forwards to the GM's cell.

1. Twilio Console → **Develop → TwiML → TwiML Bins → Create new**. Name it `voice-forward-gm`.
   Paste, replacing the GM's real number:

   ```xml
   <?xml version="1.0" encoding="UTF-8"?>
   <Response>
     <Say voice="Polly.Joanna">One moment. Connecting you to the Property Companion, a Mow and Snow Company.</Say>
     <Dial timeout="25" callerId="+12494934131">+1705XXXXXXX</Dial>
     <Say voice="Polly.Joanna">Sorry, we could not reach anyone. Please leave a message after the tone and we will call you back today.</Say>
     <Record maxLength="120" transcribe="false" />
   </Response>
   ```

   `callerId` is already the Twilio number `+12494934131` (Twilio only allows numbers you own or
   have verified). The `<Dial>` target (`+1705XXXXXXX` above) is the GM's cell — replace it with
   the real cell. Keep the greeting one short sentence — the caller is standing in a driveway.
2. Phone Numbers → **(249) 493-4131** → **Voice Configuration** → *A call comes in* → **TwiML Bin**
   → `voice-forward-gm`. Save.
3. `BUSINESS.phone` in `src/lib/constants.ts` is already set to (249) 493-4131, so the marketing
   site, the emails and the texts all show this one number.
4. Test from a phone that is not the GM's: call the number, confirm it rings the cell, hang up and
   confirm the missed call shows the **caller's** number. Then let it ring out and confirm the
   voicemail recording lands in Twilio → Monitor → Logs → Calls.

Billing: forwarded calls bill two legs (inbound to Twilio + outbound to the cell), roughly a cent a
minute each. At launch-year volume this is pennies a month.

If the GM would rather callers reach their cell directly, that is fine — but then set `BUSINESS.phone`
to the cell and accept that the number texting members differs from the number on the website. One
number is better.

### Domain, monitoring

- Apex + `www` on Vercel, `www` redirecting to apex, HTTPS enforced.
- Uptime check (free tier is fine) on `https://<domain>/` and `https://<domain>/api/health`.
  `/api/health` also reports which integrations are configured — the fastest way to spot a deploy
  that shipped without its environment.

---

## Day-to-day

### Run a dispatch (the storm)

1. `/admin/dispatch` → **New dispatch**, date + trigger note ("9 cm overnight") → **Start the route**.
2. Every active home member gets a `dispatched` snow visit, ordered by `route_order`.
   Cottages are not on the snow route unless they bought the winter driveway add-on — book those as
   one-off visits.
3. The route screen is one card per stop: driveway notes, **Navigate**, **Run this stop**.
4. Per stop: `Start` → photos → a quick-pick chip → **Done — send the report**.
5. Can't do one? **Couldn't do this one** with a reason. The client gets **nothing** automatic —
   somebody rings them. That is the whole point.
6. When every stop is settled, **Close the storm**.

### Resend a visit report

`/admin/visits/<id>` → the "Reports sent" panel lists every recipient and outcome →
**Send the report again**. Use this when a report bounced, or when a family member was added after
the visit.

### Mark an e-transfer paid

`/admin/billing` → find the invoice → **Mark paid**. The receipt goes out automatically.
For a gentle nudge (e-transfer only, one per invoice, ever): **Send a gentle reminder**.

### Generate the month's e-transfer invoices

First week of the month, for the month just worked: `/admin/billing` → set the period → **Generate**.
Safe to press twice; it skips invoices that already exist. Card members are billed by Stripe and do
not appear.

### Somebody asks to cancel

It shows on `/admin` under "Somebody asked to stop". **Call them.** Confirm the last month, thank
them, and press "I've called them". Do not try to talk them out of it — set the membership to
`cancelled` on the member page and, if they're on card, cancel the subscription in Stripe.

---

## When something breaks

### "The photo report never arrived"

1. `/admin/visits/<id>` → Reports sent. Look at the status per recipient:
   - `sent ✓` — it left us. Check Resend's dashboard for the delivery event; then their spam folder.
   - `dry_run` — `SMS_DRY_RUN` is on, or `RESEND_API_KEY` is missing in that environment.
   - `skipped` — the reason is in the row (no email, no mobile, or they texted STOP). Ring them.
   - `failed` — the provider error is in the row. Fix, then **Send the report again**.
2. Nothing logged at all? The visit probably has no photos — a visit marked done with zero photos
   deliberately sends nothing, and the Done button says so at the time.

### "A card payment is missing"

The app never asks Stripe anything at request time; it reads our `invoices` table, which the webhook
writes. So:

1. Stripe → Developers → Webhooks → your endpoint → recent deliveries. A 4xx means the signing
   secret is wrong; a 5xx means our handler threw (check Vercel logs).
2. Replay the event from the Stripe dashboard. Replays are safe — `stripe_events` makes them no-ops
   once processed, and a handler that failed removed its own row so the retry works.
3. Still nothing? The invoice may not match a membership: `membershipForInvoice` looks up by
   subscription id then customer id. Check `memberships.stripe_subscription_id` is populated.

### "A member says their card was declined"

Nothing has been suspended — the code cannot do that. Ring them. Options in order of ease: the
update-card link in their portal, an e-transfer this month, or take it over the phone.

### "Somebody texted back"

`/admin/campaigns` → Replies. Every inbound text is logged and forwarded to the staff inbox.
**Reply from your own phone.** Nothing is ever auto-replied.

### "A member wants off the texts"

They can text STOP, which sets `sms_opt_out` and suppresses SMS everywhere. Or set it by hand in
Supabase. They keep getting email if they have an address on file.

### The site is down

1. `https://<domain>/api/health` — if it answers, the app is up and the problem is narrower.
2. Vercel → Deployments → check the last deploy, roll back if needed.
3. Supabase status page. If the database is down the marketing site still serves (it is static and
   does not depend on auth) — the portal and admin will not.

---

## Seasonal calendar

Day one is **April 2027**. The launch year runs April 2027 – March 2028.

| When | What | Where |
|---|---|---|
| April | Spring cleanup round, all home members; cottage openings | `/admin/visits` → bulk |
| Early May | Book the mowing round | `/admin/visits` → bulk |
| May–mid-Oct | Mow as the lawn needs it; fertilizer spring/summer, Seasons+ only | `/admin/visits` |
| Spring + after leaf drop | Eavestroughs, Seasons+ only | `/admin/visits` |
| First week, monthly | Generate e-transfer invoices | `/admin/billing` |
| Once a member has 3+ visits | Google review ask | `/admin/campaigns` |
| Oct 15 | The second selling push — 14 more homes at standard pricing | `/admin/leads` |
| September | Fertilizer and overseeding, Seasons+ only | `/admin/visits` → Seasons+ |
| Late October | Full leaf cleanup, all home members | `/admin/visits` |
| Any 5 cm | Dispatch | `/admin/dispatch` |
| February | Referral ask, then the founding-rate step-up note | `/admin/campaigns` |
| At 25 members | Founding rates are gone — quote new leads at the regular price | `/admin/leads` |
| At 32 members | Route is full at the storm-window limit — waitlist mode on | `/admin/leads` |

---

## Before you take a real member

```bash
npm run lint && npm run typecheck && npm run test && npm run build && npm run test:e2e
npm run audit:invariants     # warns until the placeholder phone number is replaced
```

Then work through `MANUAL-CHECKS.md` top to bottom. It is the list of everything an offline build
could not prove.
