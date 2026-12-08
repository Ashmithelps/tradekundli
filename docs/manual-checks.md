# Manual checks (to do all at once at the end)

Collected per milestone instead of being checked one by one.

## Still open from earlier milestones

- M2: compare round-trip P&L with Zerodha Console (needs a real tradebook).
- M3: historical charge rates (Oct 2024–Feb 2026 NSE txn conflict, oldest set start, SEBI/GST dates).

## M5: report screen

- Upload `fixtures/synthetic/demo_month.csv` at phone width and desktop width; read every section.
- Toggle Hinglish/English; no untranslated text.
- Keyboard only: Tab through toggle, leak expanders, trips table, reset.
- Upload a wrong file, an empty file and a P&L report; check the messages.

## M6: share card

- Run `pnpm build && npx serve out`, upload `demo_month.csv` and scroll to "Apni Kundli share karo".
- With "₹ amounts chhupao" on, no ₹ appears anywhere on the preview or the PNG.
- On a phone (Android Chrome / iOS Safari), Share opens the share sheet with the image attached; on desktop Firefox it downloads instead.
- Switch to English: the card text changes.
- Read the 8 PNGs in `docs/cards/`: are the badge names and wording right?
- Replace the placeholder site URL in `src/lib/site.ts`.

## M7: launch readiness

- Check that the Zerodha Console steps on /how-to-download match the current Console UI (menu names, where the CSV button is).
- Read /privacy and /disclaimer in both languages. Is the legal wording OK with you? (Not reviewed by a lawyer.)
- Decide the domain, set `SITE_URL` in `src/lib/site.ts`, and set `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` in Cloudflare if you want analytics.
- Plausible dashboard: add the custom events as goals (full list in `docs/beta-metrics.md`); pageviews arrive as normal `pageview` events, with no trade data.
- After deploy: share the URL in WhatsApp/X/LinkedIn and check the preview image; check `/robots.txt` and `/sitemap.xml`; check the response headers from `_headers`.
- On a real phone: "Demo dekho" works; the browser console shows no CSP errors.

## M8: beta feedback

- Create the Formspree form, set `NEXT_PUBLIC_FEEDBACK_ENDPOINT`, deploy, and send one feedback + one update sign-up; check both arrive in Formspree with only the documented fields.
- In Plausible, do the one-time setup in `docs/beta-metrics.md` (goals, custom properties, funnel).
- Open `/?ref=test_1`, upload, and confirm events in Plausible carry `ref=test_1`.
- Read the consent text and the updated /privacy wording; are you OK with them?

## M10: Ledger restyle

- Compare `docs/screens/ledger/demo_month-375.png` and `-1440.png` with the approved mock-up (`docs/design/ledger-reference.dc.html` was not in the repo, so the build follows the written spec only). Check copy, spacing and section order.
- Read the new copy in both languages: hero sentence ("… led by X and Y"), score explanation, "By the hour", "Running total", "What's working", header buttons.
- Keyboard only: every button and link shows the 2px black focus ring.
- Look at the 8 new cards in `docs/cards/` and the new landing preview `public/demo/card-preview.jpg`.
- `src/app/opengraph-image.png`, `twitter-image.png` and `apple-icon.png` are still the old dark design (images, so the colour grep can't see them). Decide whether to redo them.
