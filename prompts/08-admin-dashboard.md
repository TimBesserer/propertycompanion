# Prompt 08 — Admin dashboard & field ops

The admin side is used two ways: Tim at a desk in Guelph, and the GM **standing in a driveway in the snow with a phone**. Every field flow must work one-handed on mobile: big buttons, few taps, camera-first. `/admin/*`, staff role only.

## Pages

1. **`/admin` Home** —
   - Today: active dispatch event (if any) with progress ("14 of 19 cleared"), today's scheduled visits, new leads count, cancel-requests and failed payments needing a call.
   - **Pilot gates widget** (from `docs/product-brief.md`): members vs 25 cap and vs 18 gate, Seasons+ attach % vs 40%, missed visits, cancellations vs 2, manually entered Google-review count (settings), all with green/amber/red states. This is the kitchen-table scoreboard.
2. **`/admin/members`** — list with tier, status, billing method, area; member detail: profile + contact one-tap (`tel:`/SMS), property notes (driveway/access — editable in the field), size band (Standard/Large/Estate picker — editing it never silently reprices; price stays a deliberate staff edit), membership (tier/price/status edits, attach billing via prompt 07 actions), family links, visit history, invoices, add-on jobs. Route order editable (drag or number field) — this is the plow route sequence.
3. **`/admin/visits`** —
   - **Schedule view**: upcoming visits by day; create visits singly or in bulk ("Leaf cleanup for all home members, week of Oct 26" — pick type + member filter + date range, one visit per property).
   - **Visit logging flow (the truck flow)** — from a visit card: `Start` → `Add photos` (native camera capture input, multiple, uses prompt 06's action, upload works on spotty rural data: queue + retry, show clear pending state) → optional note (voice-to-text friendly plain input, plus quick-pick chips: "Driveway + ridge cleared", "Walk salted", "Eavestroughs cleaned, before/after") → `Done` → fires the report notification. Target: 4 taps + photos from arrival to done.
4. **`/admin/dispatch`** — the storm button:
   - "New dispatch" → date + trigger note → generates a `dispatched` snow visit for every active home membership, ordered by route_order.
   - Route screen: one card per stop in order — address, driveway notes, big `Navigate` (Google Maps link), the truck flow inline, `Skip` (reason required, client gets nothing auto-sent on skip; staff follow up).
   - Event progress header; closing the event when all visits are done/skipped. (The "we're coming today" mass text is prompt 09 — leave a clearly marked hook `notifyDispatchStarted(eventId)`.)
5. **`/admin/leads`** — built in prompt 04; link it into nav properly and add the won/cap counter here if not already.
6. **`/admin/billing`** — built in prompt 07; ensure nav placement.
7. **`/admin/add-ons`** — log handyman/junk/lights jobs against a member (type, description, hours, amount prefill from constants: $75/hr 1-hr min, junk $89/$149/$249/$399), status flow requested → scheduled → done → invoiced (hands off to prompt 07). Weekly capacity hint per playbook: warn past 5 handyman hrs or 2 junk runs in a week.

## Conventions

- Mobile-first layouts for visits/dispatch; desktop-first is fine for members/billing lists.
- Destructive/irreversible actions confirm once, plainly. Everything else is one tap.
- All admin mutations are server actions with staff-role assertion server-side.

## Acceptance criteria

- Phone-width walkthrough: create dispatch → open route → complete a stop with 2 photos + chip note → client receives report email; whole stop takes ≤ ~30 seconds of interaction.
- Bulk-create fall visits generates the right set; skip flow requires a reason and sends nothing to the client.
- Gates widget reflects seeded data correctly; route order changes reorder the dispatch screen.
- Non-staff user gets redirected from every /admin URL.
- Build/lint/typecheck pass.
