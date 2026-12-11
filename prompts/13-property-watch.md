# 13: Property Watch and Lawn Care (site refocus)

> **Status: APPLIED 2026-12-11** (run through Claude Code). The change record is at
> the bottom of this file. Read CLAUDE.md first; its 2026-12-11 "Repositioning"
> paragraph and non-negotiables 1, 2 and 5 were updated for this prompt.

## The decision (Tim, 2026-12-11)

Storm-clock snow clearing in Sault Ste. Marie is shelved: too many competitors moved
in this winter. The site now sells two things:

1. **Property Watch**, available now. Scheduled checks of empty homes and cottages in
   the Soo and on St. Joseph Island, weekly or every two weeks. Each visit: walk-around,
   inside check (heat running and thermostat reading, propane level, doors and windows,
   leaks), and a photo report emailed to the owner and family. A blown path to the door
   and propane tank plus clearing the end of the driveway is a quoted add-on.
   Most insurers expect someone to check an empty house; say so.
2. **Lawn Care**, from April 2027. Spring cleanup and cuts, priced **per cut** and
   **quoted per property after a look** (cottage lawns vary a lot). Feature the
   **pre-arrival cut**: one or two cuts before the owners come up for the summer.

Tagline: **"Watched, cut and cared for"** replaces "The Mow & Snow Company".

## Pricing and payment rules for this prompt

- No prices for Property Watch or Lawn Care appear on the site. Both say
  "Quoted per property" and push to /reserve or the phone. Do not invent numbers.
- Property Watch payment: monthly by default, or pay the season up front (or half and
  half) for a little less. Say this in words; no percent, no number.
- Referral credit: "$50 off for each neighbour you refer who signs."
- HST is on hold: set `TAX_ENABLED=false` in `.env.example` and `.env.local`, and
  remove every "+ HST" from customer-facing copy. Leave the HST code path intact.
- The Seasons / Seasons+ monthly memberships and the founding-rate cohort come off the
  site entirely. Keep their constants in `lib/constants.ts` (history, Stripe setup,
  seed data) but nothing in `(marketing)` may render them. Flag anything that can't
  be hidden without a schema change instead of changing the schema.

## Scope

- `src/lib/constants.ts`: `BUSINESS.tagline` to "Watched, cut and cared for".
  `cottage_watch` tier keeps its id; customer-facing `name` becomes "Property Watch",
  tagline, priceNote ("Quoted per property"), features and detail rewritten to the
  scope above (homes and cottages, Soo and island, weekly or every two weeks, snow
  path add-on, photos by email, no sign-in needed). Add a `LAWN` copy block for the
  per-cut offer and the pre-arrival cut. Update `COPY` hero lines.
- `src/app/(marketing)/page.tsx` (home): hero leads with Property Watch ("Away this
  winter? We check the house every week and send you the photos." or similar in the
  brand voice), second band is Lawn Care, reserve now for April. Remove storm-clock,
  5 cm, plow and founding-rate content.
- `src/app/(marketing)/cottage-watch/` becomes `src/app/(marketing)/property-watch/`.
  Add a permanent redirect /cottage-watch to /property-watch in `next.config.mjs`.
  Fix every internal link.
- `src/app/(marketing)/memberships/`: becomes the Lawn Care page (route
  `/lawn-care`, redirect /memberships to it). Per-cut quote, pre-arrival cut, spring
  cleanup. No tier cards, no monthly prices.
- `src/app/(marketing)/families/page.tsx`: point it at adult kids whose parents winter
  down south: we watch Mom and Dad's house and you get the photos too.
- `src/lib/faq.ts` and the FAQ page: remove storm-clock, plow, founding-rate and
  membership-pause questions. Add: keys and lockbox; what we check inside; what happens
  if we find a problem (we call you, then the heating or propane company you choose);
  how often your insurer needs a check; how payment works (monthly, or the season up
  front for a little less); the referral credit; what a lawn quote involves.
- `src/app/(marketing)/reserve/page.tsx` and `src/lib/schemas/lead.ts`: service choices
  become Property Watch ("Starts this week"), Lawn Care ("Starts April 2027"), Both,
  Not sure. Keep old enum values valid so existing leads still parse; add new values
  rather than removing.
- `src/lib/seo.ts`, `src/app/llms.txt/route.ts`, `src/app/opengraph-image.tsx`,
  `SiteFooter`, `EmailShell`, layout metadata: tagline and service sweep.
- `assets/brand/` and `public/`: if any logo SVG has "Mow & Snow" baked in, list it in
  the change record; don't redraw logos.

Deliberately unchanged: admin, portal, Stripe/billing code, migrations, visit types,
the photo pipeline. (Photos-as-attachments and the visit checklist are prompt 14.)

## Acceptance criteria

- [ ] `npm run build`, `npm run lint`, `npm run typecheck` all pass
- [ ] grep of `src/app/(marketing)`, `src/components/marketing`, `src/lib/faq.ts`,
      `src/lib/seo.ts`, `src/app/llms.txt` finds none of: "Mow & Snow", "5 cm",
      "storm", "plow", "founding", "+ HST", "$145", "$165", "$199", "$225", "pilot"
- [ ] /cottage-watch and /memberships redirect (308) to /property-watch and /lawn-care
- [ ] Home hero leads with Property Watch; Lawn Care is the second band
- [ ] No price for Property Watch or Lawn Care appears anywhere; both say quoted per property
- [ ] Phone number still on every page and error state; 19px base and AA contrast unchanged
- [ ] /reserve accepts the new service choices and an old `seasons` lead still loads in /admin/leads
- [ ] Update this file's status line to APPLIED with the date and a "What was changed" list,
      as in prompt 12

## What was changed

- `src/lib/constants.ts`: `BUSINESS.tagline` is now "Watched, cut and cared for". The
  `cottage_watch` tier keeps its id and cents (history, Stripe setup) and is renamed
  Property Watch, with a new tagline, `priceNote` "Quoted per property", CTA "Watch my
  place", and features and detail covering homes and cottages, the Soo and the island,
  weekly or every two weeks, the inside check, the call-you-first rule, emailed photos
  with no sign-in, and the snow-path add-on. New `SERVICE_STARTS` and a `LAWN` copy
  block (cleanup, per-cut pricing, the pre-arrival cut, how the quote works). In
  `COPY`: new hero lines (`heroHeadline`, `heroSub`), plus `quotedLine`, `paymentLine`
  (monthly, or the season up front or half and half "for a little less", never
  required), `referralLine` and a two-service `serviceStartLine`. `monthlyLine`,
  `trustStrip` and the "Billed monthly" trust pillar were reworded so they no longer
  say "never a season ahead". Removed `COPY.foundingLine`, `foundingRateLine`,
  `ridgeLine` and `sizeBandFootnote`, which only the marketing site used. Seasons /
  Seasons+, `SIZE_BANDS`, `hasFoundingRate()` and `LAUNCH` are unchanged.
- `src/app/(marketing)/page.tsx`: the hero leads with Property Watch. The second band
  is Lawn Care ("from April. Reserve now.", with the pre-arrival cut). Then: how
  Property Watch works, with the insurer line; a "Paying for it" band with the
  payment and referral lines; the trust band; a family band for parents wintering
  south, linking to /families; the FAQ. Removed the tier cards, founding banner,
  add-on prices and all snow-route copy.
- `src/app/(marketing)/cottage-watch/` is now `property-watch/` (git mv) and was
  rewritten: what a check covers (outside, heat, propane, doors and windows, leaks),
  how often and the insurer, what happens if we find a problem, the photo report,
  add-ons with no prices, and payment.
- `src/app/(marketing)/memberships/` is now `lawn-care/` (git mv) and was rewritten
  from `LAWN`: per-cut quote, spring cleanup, the pre-arrival cut, how the quote works,
  what we don't do (the pesticide line), and "reserve now for April". No tier cards,
  no prices.
- `next.config.mjs`: permanent (308) redirects from /cottage-watch to /property-watch
  and from /memberships to /lawn-care.
- `src/app/(marketing)/families/page.tsx`: rewritten for adult kids whose parents
  winter down south. We watch Mom and Dad's house, the parent decides who gets the
  reports, the reports never include billing, and you can pay from away.
- `src/lib/faq.ts`: removed the storm-clock, ridge, missed-storm, founding-rate,
  size-band and "only a few months" (pause) questions. Added keys and lockbox, what we
  check inside, finding a problem, how often your insurer needs a check, billing
  (monthly or the season up front), the referral credit, what a lawn quote involves,
  snow (add-on only), and "Do I need to sign in anywhere?". "Is HST extra?" now
  answers no (not registered yet). Question wording kept stable where the portal help
  page selects by text. The `/faq` meta description was updated.
- `src/lib/schemas/lead-options.ts` and `lead.ts`: the form now offers
  `property_watch` ("starts this week"), `lawn_care` ("starts April 2027"), `both`
  and `not_sure`. The old values (`seasons`, `seasons_plus`, `parents`,
  `cottage_watch`) live in `LEGACY_SERVICE_OPTIONS`; they still pass Zod and still get
  labels in admin. `leads.service_interest` is plain `text`, so no schema change.
- `src/app/(marketing)/reserve/page.tsx` and `ReserveForm.tsx`: the page is now
  "Reserve your spot" with two-service start copy. Old `?tier=` links map onto the
  new choices. Because the "for my parents" option is gone from the list, the parents'
  block now opens from an "It's my parents' place, not mine" checkbox, which is
  pre-ticked from /families (`?tier=parents`). Hints and the "what happens next"
  steps were updated for away owners.
- `src/app/(admin)/admin/leads/page.tsx`: one line in `guessTier()`. `property_watch`
  and `both` leads now pre-pick the `cottage_watch` tier in the convert form.
- `src/lib/seo.ts`: JSON-LD offers for Property Watch and Lawn Care with no price
  fields. `membershipsJsonLd` / `cottageWatchJsonLd` became `lawnCareJsonLd` /
  `propertyWatchJsonLd`.
- `src/app/llms.txt/route.ts`: rewritten for the two services, with no prices, the
  payment and referral lines, and the new page list.
- `src/app/opengraph-image.tsx`, `src/app/layout.tsx` (default description),
  `SiteHeader`, `SiteFooter` (nav, "Sign in", the referral line in place of the
  founding line), `EmailShell` (trust line from `COPY.trustStrip`), `sitemap.ts`,
  `not-found.tsx`, the contact page's "Where we work" text, and the `BrandMark` alt
  text (now just "Property Companion").
- HST: `TAX_ENABLED=false` in `.env.example` and `.env.local`, with an updated
  comment. The `money.ts` header documents the hold. The code default and the HST
  code path are untouched.
- `src/components/marketing/TierCards.tsx`: deleted (nothing renders tiers on the
  site now).
- `src/components/ui/PhoneLink.tsx`: an existing bug, fixed. The global
  `a { color: navy }` rule beat `text-white` on the wrapper, so the phone number
  rendered navy-on-navy (invisible) in the footer and every navy band. When the
  caller passes a colour class, the link now inherits it.
- Tests: `tests/e2e/public.spec.ts` covers the new routes, the hero order, "no price,
  quoted per property, no + HST", "up front only beside monthly", the four reserve
  choices, legacy `?tier=` mapping, the parents checkbox, the 308 redirects and the
  sitemap. `tests/e2e/a11y.spec.ts` routes were updated. `tests/unit/schemas.test.ts`
  covers new and legacy values.

Logos (not redrawn, as instructed): all four SVGs in `assets/brand/` have "THE MOW &
SNOW COMPANY" baked in: `property-companion-horizontal.svg`, `-stacked.svg` and
`-navy.svg` as a text line, and `-icon.svg` only in a comment. So do their copies in
`public/brand/`. `public/brand/property-companion-horizontal.svg` is the site header
logo, so the old tagline still shows at the top of every page until the logo is
redrawn. `src/app/icon.svg` has it only in a comment.

Deliberately unchanged: admin (apart from the one `guessTier` line), portal,
Stripe/billing code, migrations, visit types and the photo pipeline. Things to pick up
later:
- The receipt email (`Receipt.tsx`), the portal billing page and admin billing still
  print an "HST" label. With `TAX_ENABLED=false` the amount is $0, but the line still
  shows ("HST (13%)" in the receipt).
- The portal help page loses the ridge and missed-storm questions, because it picks
  FAQs by exact wording.
- `CLAUDE.md`'s architecture comment still lists `memberships` and `cottage-watch`.

Verified: `npm run build`, `lint` and `typecheck` pass. Unit tests: 42 of 42. The
public and a11y Playwright suites pass on desktop and mobile (81 passed, 1
mobile-only skip), including the 308s, axe AA and 19px. The acceptance grep finds
nothing, case-insensitive. The invariant audit passes. The "old `seasons` lead in
/admin/leads" check was proved at the code and unit level (the stored text is
labelled, and `guessTier` falls back to Seasons). It was not tried against a live
database, because there is no local Supabase stack.
