# Prompt 06 — Photo reports

The photo report is the product: "a photo to your phone after every visit." Build the full pipeline: upload (admin side, minimal here — full admin flow in prompt 08), storage, portal display, and the notification email.

## Storage & access

- Private bucket `visit-photos` (created in prompt 02). Path convention: `{property_id}/{visit_id}/{uuid}.jpg`.
- Server-side image handling: on upload, resize to max 1600px long edge + strip EXIF GPS (sharp), store one display size + a 400px thumbnail (`..._thumb.jpg`). Keep originals out — the display size is the record.
- All reads via signed URLs (1h) generated in a server component/action **after** an RLS-checked query proves the viewer may see that visit. Never render a raw storage path to the client. No hotlinking photos into emails.

## Upload (staff-only server action)

- `uploadVisitPhotos(visitId, files[], kind)` — accepts multiple photos, validates staff role, size/type limits (HEIC/JPEG/PNG → JPEG), writes visit_photos rows with sort order. Used by a minimal drop-zone on the admin visit page for now (prompt 08 builds the full truck-friendly flow around it).
- Support `kind: before | after | general` — the eavestrough before/after pairing is a selling point; render pairs side-by-side when both exist.

## Portal display

- **Visit detail page** (`/portal/visits/[id]`): date + plain-language summary at top, then photos large (full column width, lazy-loaded, tap → full-screen lightbox with swipe — keep it dependency-light or use native scroll-snap). Before/after pairs labelled. Caption under each photo if present.
- **Timeline** thumbnails from the thumb size.
- Photo alt text: caption or "{visit type} photo, {date}".

## The report notification

- When a visit is marked **done** with ≥1 photo (trigger from the status-change server action, not a DB trigger): send the report email via Resend to the client **and every active family_link** for that property, respecting each profile's `contact_pref` where possible (email for now; SMS lands in prompt 09 behind the same notification function — build `lib/notifications/visit-report.ts` as the single entry point so 09 only adds a channel).
- Email content: brand header, "{Type} done at {address}" ("Driveway cleared and salted — ridge included"), completed time, the client_visible_note, and a big button "See the photos" → magic-link-friendly URL to the visit page. **No photo attachments/embeds** — the portal is the record and the private URL is the point.
- Family variant: first line "Here's today's report from {client first name}'s place."
- Log sends in a `notifications` table (new migration): visit_id, profile_id, channel, status, sent_at — so the admin can see "report sent ✓" and 09 can retry/extend.

## Acceptance criteria

- Staff uploads 3 photos to a seeded visit → marks it done → client + linked family each get the email → link opens the visit with photos rendered from signed URLs.
- A family user from a different property cannot open that visit URL (RLS + signed-URL flow verified).
- EXIF GPS is stripped from stored files (verify with exiftool or equivalent).
- Before/after pair renders side-by-side and labelled on the visit page.
- Build/lint/typecheck pass.
