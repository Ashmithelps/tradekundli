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
- Set `NEXT_PUBLIC_SITE_URL` (the share card shows its host).

## M7: launch readiness

- Check that the Zerodha Console steps on /how-to-download match the current Console UI (menu names, where the CSV button is).
- Read /privacy and /disclaimer in both languages. Is the legal wording OK with you? (Not reviewed by a lawyer.)
- Decide the domain and set `NEXT_PUBLIC_SITE_URL` in Vercel (Production env); set `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` there too if you want analytics. Redeploy after changing either.
- Plausible dashboard: add the custom events as goals (full list in `docs/beta-metrics.md`); pageviews arrive as normal `pageview` events, with no trade data.
- After deploy: share the URL in WhatsApp/X/LinkedIn and check the preview image; check `/robots.txt` and `/sitemap.xml`; check the response headers from `vercel.json` (e.g. `curl -I https://<domain>/` and `curl -I https://<domain>/_next/static/<any file>`).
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

## M11: What-if rules

- Decide the 14:00 test value (see the comment in `src/lib/whatif/whatif.test.ts`): the spec's +₹18,661.50 is per planted lot; the app's round trips give +₹5,739.50.
- Look at `docs/screens/ledger/whatif-suggested-375.png` and `-1440.png`.
- Upload demo_month.csv: type in a rule box and check the result updates shortly after you stop typing; a bad value (e.g. time 16:00) shows the error and the rule is ignored.
- Turn on a rule that makes things worse (e.g. max 1 trade a day on a profitable file) and check the red "would have cost you money" sentence.
- Read the Hinglish rule labels and the honesty note.

## M12: Break-even meter

- Decide the 02_expiry_gambler test values together with the M11 question: spec numbers (44 losses, avg ₹3,453.57, break-even 53.8%) are per planted lot; the app's round trips give 38 losses, avg ₹3,998.87, win rate 44.9%, break-even 57.4%.
- Look at `docs/screens/ledger/breakeven-375.png` and `-1440.png`; toggle Net/Gross on the demo file.
- Upload `nifty_intraday_simple.csv` (3 trips): the meter is greyed with the "Thoda aur data chahiye" note.
- Card PNGs in `docs/cards/` now have the "Break-even · Needs X% · Has Y%" line (hidden when fewer than 20 decided trips).

## M13: Tilt meter

- Look at `docs/screens/ledger/tilt-375.png` and `-1440.png` (demo file: "Thoda tilt", 1.3×, links to leak #3).
- Upload `fixtures/synthetic/01_revenge_trader.csv`: expect "High tilt", about 1.7×.
- Upload `03_disciplined_trader.csv`: greyed block with the "not enough data" reason.
- Click "Leak #N wala hi pattern": it should scroll to the revenge leak row.
- Futures size: the app has no lot-size table, so futures are always left out of the size comparison (footnote shown when a file has futures). Decide if you want a dated lot-size table later.
- Share cards in `docs/cards/` now show "Tilt: …" next to the break-even line.

## M14: Free vs Pro (interest test)

- Look at `docs/screens/pro/pro-375.png` and `pro-1440.png`; read the Hinglish and English copy (title, rows, note).
- Upload page: "Pro jaldi aa raha hai · dekho kya plan hai" opens the table; the header "Pro" link opens and scrolls to it, also from /privacy (goes to `/#pro`).
- Click "Main interested hoon", reload: the "✓ Aap list mein ho" stays (localStorage `tk_pro_interest`). Clear site data to see the button again.
- With Formspree set: one submission with only type/ref/lang/ts; in Plausible add `pro_interest` as a goal (custom property `lang`).
- The "—" marks use --faint on the Pro tint/paper (2.96:1 / 3.21:1): below 3:1 on the tint, but each has the text "Not included" for screen readers. Decide if you want them darker.
