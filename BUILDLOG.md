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
