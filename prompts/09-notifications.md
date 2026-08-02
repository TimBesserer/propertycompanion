# Prompt 09 — SMS & notification campaigns

Add SMS via Twilio and the season's planned touchpoints. Email exists (Resend); this prompt makes SMS a channel in the same notification layer and adds the playbook's scheduled asks. **A Canadian number with the 705 area code, registered properly (A2P), is a prerequisite — flag setup steps in the summary, don't fake them.**

## Channel layer

- Extend `lib/notifications/` so every notification declares content per channel (sms/email) and recipients resolve by `contact_pref` (+ hard fallback: no email on file → SMS; no mobile → email). Log everything in the `notifications` table with channel, status, provider id.
- Twilio client server-side only; `TWILIO_*` env vars; a `SMS_DRY_RUN` flag that logs instead of sending (default on outside production).
- Inbound: configure the webhook route for replies; **any reply** is forwarded to staff email/SMS and logged — seniors will text back "thank you" and questions; a human answers. STOP/unsubscribe handled per Twilio compliance; mark profile `sms_opt_out`.

## Notifications to wire

1. **Dispatch announcement** — implement `notifyDispatchStarted(eventId)` (hook left in prompt 08): to every member on the event, respecting prefs: "Property Companion: {snow}'s here — we're coming today. Your driveway, ridge and walk will be cleared and you'll get a photo when it's done. No need to call." Sent once per event, idempotent.
2. **Visit report SMS** — add SMS variant to prompt 06's report: "Done at {address} — driveway cleared, ridge included, walk salted. Photos: {short link}". Short link = the visit URL (magic-link login makes this workable; keep URLs short via visit id).
3. **Payment nudges** (e-transfer members, staff-triggered from admin billing, never automatic-aggressive): gentle single reminder template.
4. **The November review ask** (staff-triggered campaign button, per member, only after ≥3 completed visits): "It's been a good fall at {address}. If you're happy with the work, a Google review helps our small family business more than any ad: {review link}." Review link in settings. Track sends; never send twice.
5. **The February asks** (same campaign pattern): referral ("who on your street needs this next year?") and conversion ("keep this year-round at spring pricing?") — response is a phone call, not a form; the SMS just invites the reply.

## Admin campaign UI

- `/admin/campaigns`: the three campaign buttons (review / referral / conversion) with eligible-member preview, per-member send checkboxes, sent-history. Plus a notifications log view (filter by member/channel/status) so "did Mrs. K get her text?" is answerable in five seconds.

## Acceptance criteria

- Dry-run mode: dispatch announce + visit report produce correct logged payloads for pref/fallback matrix (email-only member, SMS-only member, family links).
- Live test against a Twilio test number where feasible: report SMS delivers, reply forwards to staff, STOP marks opt-out and suppresses future sends.
- Campaign send is idempotent per member; eligibility (≥3 visits for review ask) enforced.
- No notification path sends to `sms_opt_out` profiles.
- Build/lint/typecheck pass.
