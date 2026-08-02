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
