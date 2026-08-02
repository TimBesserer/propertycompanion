# Prompt 00 — Session context primer

> Paste this at the start of any Claude Code session on this repo, before the numbered prompt you're working on.

Read `CLAUDE.md` and `docs/product-brief.md` in full before doing anything.

You are building the web platform for Property Companion, a home care membership pilot in Sault Ste. Marie, Ontario (~25 members, Sept 2026–Mar 2027), designed to scale to ~350 members. Stack: Next.js 15 App Router + TypeScript + Tailwind, Supabase (auth/Postgres/storage), Stripe (CAD), Resend, Vercel.

Hold these constraints in every decision:

1. **No prepay, ever** — monthly billing after the work is the trust wedge. Nothing may collect a season ahead.
2. **Photo reports are the product** — every visit produces photos; the client and opted-in family see them in the portal.
3. **Senior-first** — 19px+ serif body text, WCAG AA, magic-link auth (no passwords), phone number visible everywhere including error states.
4. **Two-person company** — minimal dependencies, boring technology, admin UI usable one-handed on a phone in a truck.
5. **Build for 25, architect for 350** — no over-engineering, but no schema dead-ends.

Work only on the scope of the numbered prompt I give you next. When done: `npm run build && npm run lint && npm run typecheck` must pass, and walk me through the prompt's acceptance criteria before declaring it complete. If anything in the prompt conflicts with CLAUDE.md, stop and ask.
