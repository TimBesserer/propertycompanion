# RUN-ALL — One-shot build prompt

> Paste this single prompt into Claude Code in the repo root to build the entire site in one run.

Build the complete Property Companion platform by executing every prompt in `prompts/` in order, 01 through 10, in this one session. Do not stop to ask questions unless you hit a true blocker with no reasonable default — make the sensible call, log it, and keep going.

## Before you start

1. Read `CLAUDE.md`, `docs/product-brief.md`, and `prompts/00-context.md` in full. Then read all ten numbered prompts before writing any code, so early decisions (schema, constants, notification layer) serve the later prompts.
2. Detect what's live: check `.env.local` and the CLI for a linked Supabase project, Stripe test keys, and a Resend key.
   - **Live mode** (keys present): apply migrations, run seeds, verify against the real services.
   - **Offline mode** (missing keys): build everything anyway. Write migrations and seed scripts that will run cleanly when linked, keep all external calls behind the existing dry-run/flag patterns, and record every check you couldn't perform live.
3. Create `BUILDLOG.md` at the repo root and keep it updated as you go.

## Standing decisions (do not re-open)

- **HST is charged: 13%, `TAX_ENABLED=true` by default.** Every displayed price reads "+ HST"; every invoice on both rails shows subtotal + HST + total.
- All of CLAUDE.md's non-negotiables hold: no prepay of any kind, monthly Stripe prices only, photo privacy via signed URLs, magic-link auth, senior-first accessibility, phone number everywhere.
- Placeholder phone 705-555-0123 stays until launch; keep it in one constant.
- Twilio work in prompt 09 runs with `SMS_DRY_RUN=true`. Prompt 10's deploy steps: execute what you can locally (tests, audits, health route, CI workflow, runbook); document the rest as exact commands in the runbook rather than skipping silently.

## Per-prompt loop (repeat for 01 → 10)

1. Announce which prompt you're on (one line).
2. Implement the full scope of that prompt file — no more, no less. If a prompt conflicts with something already built, the later prompt wins; note the change in BUILDLOG.
3. Gate: `npm run build && npm run lint && npm run typecheck` must all pass before moving on. Fix failures now, not later.
4. Self-verify the prompt's acceptance criteria. For each: **verified** (say how), or **deferred** (needs a live service/human — add it to `MANUAL-CHECKS.md` with exact steps to verify later).
5. Log in `BUILDLOG.md`: what was built, criteria verified/deferred, decisions made and why.
6. `git add -A && git commit -m "Prompt NN: <summary>"`.

Never mark a prompt complete with a failing gate. If something is truly impossible in this environment, build the surrounding code, stub it behind a clearly named TODO with the reason, log it, and continue — a stub with a note beats a stall.

## When all ten are done

- Run the full test suite one final time; fix anything red.
- `grep -ri "TODO\|FIXME" src/` — resolve or justify each in BUILDLOG.
- Confirm the repo-wide invariants one last time: no non-monthly Stripe price, no prepay path, no public photo access, "+ HST" on all displayed prices, phone number on every error state.
- Finish with a summary: what's live-verified vs deferred, the contents of `MANUAL-CHECKS.md`, and the exact next actions for me (create Supabase project, add keys, run `supabase db push`, run `scripts/stripe-setup.ts`, deploy to Vercel, replace the phone number).

Work through the night if you have to. The route gets plowed end to end.
