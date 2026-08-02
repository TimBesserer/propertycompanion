# Prompt 01 — Scaffold the project

Scaffold the Property Companion app in this repo (repo root = project root, don't nest a subfolder).

## Do

1. **Next.js 15** with TypeScript (strict), App Router, ESLint, Tailwind CSS, `src/` directory, import alias `@/*`.
2. **Brand tokens** in Tailwind config from CLAUDE.md: colors (`navy #16405f`, `navy-dark #0e2c42`, `amber #b0722a`, `amber-lt #faf3ea`, `ink #22303c`, `bg #fdfcfa`, `line #d8dee3`, `slate #66727c`), font families (`serif: Georgia` for body, `sans: Helvetica Neue/Arial` for headings/UI), base font size 19px. Global styles: `bg` page background, `ink` text, comfortable line-height (1.6).
3. **Route groups**: `(marketing)` with its own layout (header with logo + phone CTA, footer), `(portal)/portal` and `(admin)/admin` with placeholder layouts and pages that render "coming soon". Home page at `(marketing)/page.tsx` can be a one-line placeholder — prompt 03 builds it.
4. **Brand assets**: copy `assets/brand/*.svg` into `public/brand/`. Header uses `property-companion-horizontal.svg` on light backgrounds; a white-on-navy treatment can inline the icon SVG (see the original site's header for the inline icon markup). Favicon from `property-companion-icon.svg`.
5. **Clients**: `src/lib/supabase/client.ts` (browser), `server.ts` (server components/actions, cookie-based via `@supabase/ssr`), `admin.ts` (service role, server-only guard: `import 'server-only'`). `src/lib/stripe.ts` with the Stripe SDK pinned to a fixed API version. These can be wiring-only until later prompts use them.
6. **Env**: `.env.example` listing every variable from README with placeholder values; `.env*` gitignored.
7. **Scripts** in package.json: `dev`, `build`, `lint`, `typecheck` (`tsc --noEmit`).
8. **UI primitives** in `src/components/ui/`: `Button` (amber solid, ghost, navy variants — large 16px+ padding tap targets), `Card`, `Input`, `Label`, `PhoneLink` (renders the business phone as a tappable `tel:` link — single source of truth for the number in `src/lib/constants.ts`, use the placeholder 705-555-0123).
9. `src/lib/constants.ts`: business name, tagline ("The Mow & Snow Company"), service area, phone, email, pricing table (tiers, monthly cents, feature lists) — typed and exported so marketing pages and Stripe setup share one source of truth.

## Don't

- No auth logic yet (prompt 02). No real page content (prompt 03). No extra UI libraries — Tailwind + hand-rolled primitives only.

## Acceptance criteria

- `npm run dev` renders the marketing layout: header with logo + phone button, footer with trust line ("Insured · Police-checked · Billed monthly, never a season ahead").
- `/portal` and `/admin` render their placeholder layouts.
- Body text is Georgia 19px on `#fdfcfa`; a sample `Button` is amber with white text.
- `npm run build`, `lint`, `typecheck` pass. `.env.example` complete.
