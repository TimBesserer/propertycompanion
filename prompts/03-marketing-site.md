# Prompt 03 — Marketing site

Build the public site in the `(marketing)` route group. **The copy already exists and is tested** — port it from `docs/product-brief.md` (copy bank + tier tables) and mirror the structure/voice of the original single-page site the sections below reference. Serif body, big type, warm and plain-spoken. All pages static/SSG, no client JS beyond the FAQ accordion (use native `<details>`) and mobile nav.

## Pages

1. **`/` Home** — port the original landing page structure:
   - Hero (navy gradient): "Your lawn. Your leaves. Your eavestroughs. Your driveway. One local team, fall to spring." + sub + service-area line + CTAs ("Reserve your founding spot" → /reserve, ghost "See prices" → /memberships).
   - Founding banner: 25 memberships, founding rate kept for year one, billed monthly, cancel anytime, nobody ever pays a season ahead.
   - How it works (3 steps: Join in one call / We just come / Photo when it's done).
   - Membership cards (Seasons $145, Seasons+ $199 highlighted amber "Most popular", Cottage Watch $95–135) — pull tiers from `lib/constants.ts`; each card CTA → /reserve with tier preselected via query param. Under the cards, one shared standard-lot footnote (a constant, never hand-typed per page): prices are for a standard city lot — a one- or two-car driveway and a typical lawn; larger properties add a flat $25–50/month, confirmed with a free quote before you join, and your price never changes mid-season.
   - Trust band (navy): police-checked, insured & bonded, never pay ahead, a local family.
   - Family section (amber-lt): "Live away? This one's for you." … "It's the text that replaces the worry." CTA "Set it up for my parents".
   - FAQ (native details/summary — port all 7 Q&As from the original site verbatim).
   - Footer with founding-season line.
2. **`/memberships`** — expanded tier detail: full include-lists, the add-ons list with prices, the honest exclusions ("Fertilizer and seed only; no pesticide spraying — that legally requires a licensed exterminator, and we stay on the maintenance side of that line."), founding-member deal explained. All displayed prices are **plus HST** — show it plainly ("$145/month + HST") on every price, cards included; no hidden-fee surprises. Include the size-band explainer here in full: what Standard covers, the flat Large/Estate adders, that the band is set once by the free quote and the monthly bill never moves after that — priced-by-driveway is normal in this market; one flat number that never surprises you is not.
3. **`/cottage-watch`** — St. Joe's page: what a check covers (security, heat, sump, leak scan, post-storm roof/tree), fall closing, photo report every visit, add-ons. Aimed at away-owners; mention "our own cottage is on St. Joe's".
4. **`/families`** — the Toronto-daughter page: the winter worry, join for them, photo to *your* phone, billing to you while service goes to them, how the family share works in the portal. This page is the SEO/Facebook landing target.
5. **`/faq`** — all FAQs (home page shows top 7; this page can add billing, cancellation, service-area, insurance-certificate questions consistent with the brief).
6. **`/contact`** — phone-first: big PhoneLink, hours (7am–9pm), then a simple message form (name, phone, message) that creates a lead with `service_interest = 'contact'` (wire to the same server action as /reserve, or stub it and finish in prompt 04).
7. **`/reserve`** — page shell with heading "Reserve one of the 25 founding spots" and a placeholder for the form (prompt 04 builds it).

## Also

- Metadata API: unique title/description per page (port the original meta description for home). OpenGraph image using the lockup on navy.
- `sitemap.ts` + `robots.ts`.
- Header: logo, nav (Memberships, Cottage Watch, For Families, FAQ, Contact), phone CTA button always visible including mobile. Footer: NAP (name/area/phone), trust line, founding-season line.
- Accessibility pass: landmarks, single h1 per page, focus states (amber outline), AA contrast (watch amber-on-white for text — use it for buttons/accents, `navy`/`ink` for text).

## Acceptance criteria

- All 7 routes render with real copy (no lorem ipsum anywhere).
- Lighthouse (mobile) on `/`: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95.
- Every page shows the phone number without scrolling on mobile.
- No prepay language anywhere; "billed monthly, never a season ahead" appears on home, memberships, and footer.
- Every displayed price carries "+ HST" (pull the suffix from a shared price formatter, not hand-typed per page).
- The standard-lot footnote renders on `/` and `/memberships` from the shared constant.
- Build/lint/typecheck pass.
