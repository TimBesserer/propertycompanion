# Build prompts

Ordered, self-contained prompts for building the Property Companion platform with Claude Code.

**How to use (step by step):** open Claude Code in the repo root, paste `00-context.md`, then paste the numbered prompt you're on. Work strictly in order — each builds on the last. A prompt is done only when its acceptance criteria pass and `npm run build && npm run lint && npm run typecheck` are clean. Commit after each prompt.

**How to use (one shot):** paste `RUN-ALL.md` instead — it drives all ten prompts in order in a single session, gates each on build/lint/typecheck, commits per prompt, and leaves `BUILDLOG.md` + `MANUAL-CHECKS.md` describing what was verified vs what needs live keys. Best run with `.env.local` already filled (Supabase project linked, Stripe test keys, Resend key) so more gets verified live.

| # | File | Builds | Depends on |
|---|---|---|---|
| 00 | 00-context.md | Session primer (paste every session) | — |
| 01 | 01-scaffold.md | Next.js + Tailwind + brand + clients | — |
| 02 | 02-database-auth.md | Schema, RLS, magic-link auth, seed | 01 |
| 03 | 03-marketing-site.md | All public pages | 01 |
| 04 | 04-booking-flow.md | Reserve form → leads → admin queue | 02, 03 |
| 05 | 05-client-portal.md | Portal: home, visits, family sharing | 02 |
| 06 | 06-photo-reports.md | Photo pipeline + report emails | 05 |
| 07 | 07-stripe-payments.md | Subscriptions, e-transfer ledger, receipts | 05 |
| 08 | 08-admin-dashboard.md | Members, visit logging, dispatch, gates | 04–07 |
| 09 | 09-notifications.md | Twilio SMS + review/referral campaigns | 06, 08 |
| 10 | 10-launch.md | Tests, audits, deploy | all |
| 11 | 11-size-bands.md | Retrofit: size-band pricing (Standard / Large / Estate) | 02–08 |

Prompt 11 retrofits size-band pricing onto an **already-built** app; fresh builds don't need it — the band spec is baked into prompts 02–08, so RUN-ALL picks it up automatically. Minimum viable pilot = 01–08 (SMS can start as email + manual texting from the GM's phone). 09 removes the manual texting; 10 is the launch gate — don't take real members before it passes.
