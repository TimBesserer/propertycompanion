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
