# Prompt 04 — Booking / reservation flow

Build the founding-spot reservation flow: public form → lead in DB → email to staff → admin review queue. This replaces the old formsubmit.co form. Quoting stays human (satellite measure + drive-by per the playbook) — the software's job is capture, notify, and track, not auto-price.

## Public form (`/reserve`)

- Fields: name*, phone*, email (optional — many seniors won't have/use it), property address*, area (Soo / St. Joseph Island)*, "What do you need?" select (Seasons / Seasons+ / A membership for my parents' home / Cottage Watch / Not sure yet, let's talk — preselect from `?tier=` query param), "How did you hear about us?" (free text), notes (optional).
- Multi-audience touch: if "for my parents' home" is chosen, reveal a second address/contact block ("Your parents' address", "Best way to reach them, if we should").
- Validation: Zod schema shared between client and server. Server Action inserts via service-role client (leads has no public grants), rate-limited (basic in-memory or upstash-free approach; keep it simple) and honeypot-protected. No CAPTCHA — seniors.
- Success state (not a redirect to a bare page): warm confirmation — "You're on the list. We'll call you within a day — usually within the hour." + phone number + what happens next (quick look at the property, we confirm your price, welcome pack on the doorstep).
- Failure state: apologize plainly and show the phone number big.

## Notifications

- Email to staff inbox (Resend, from `lib/email/`): lead details formatted for a phone screen, one-tap `tel:` link on the lead's number. Subject: "New founding-spot request — {name} ({service})".
- React-email template with the brand header; plain-text fallback.

## Admin review queue (`/admin/leads`)

- Table/list of leads newest-first, status chips (new / contacted / quoted / won / lost), tap to expand: full details, editable notes, status buttons, `tel:` and `mailto:` links.
- "Won" action opens a convert flow: creates profile (if email present, else records phone-only client and staff can add email later), property, and a `pending` membership. Staff pick the property's **size band** (Standard / Large / Estate — three big buttons, from `SIZE_BANDS`), and the monthly price prefills to **tier base + band adder** ($0/$25/$50), recomputing when tier or band changes but staying editable — the founding rate we shook hands on is the one that counts. The band is stored on the property. Don't wire billing yet — prompt 07 attaches Stripe.
- Counter on the admin nav: "{n} new leads". Show total won vs the 25-member cap; at 25, surface the stop-selling banner: "Route is full — start the spring waitlist."
- Waitlist mode toggle (site setting in a `settings` table, staff-editable): when on, `/reserve` heading and CTA copy switch to spring-waitlist language ("We're full this winter; you're first on the spring list.") — same form, leads flagged `service_interest = waitlist:{tier}`.

## Acceptance criteria

- Submitting the form creates a lead, sends the staff email, shows the warm success state; invalid input never reaches the DB.
- Anon users cannot read/write leads directly through supabase-js (verify against the API).
- Lead → Won → client + property + pending membership appear correctly, visible in Supabase.
- Waitlist toggle flips /reserve copy without a deploy.
- Contact-page form (prompt 03) now uses the same pipeline.
- Build/lint/typecheck pass.
