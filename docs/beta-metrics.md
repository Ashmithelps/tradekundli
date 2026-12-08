# Beta metrics

What to measure in the beta, and how to build it in Plausible. Nothing here involves trade data:
analytics events carry only short codes (see `src/lib/analytics/events.ts` and `/privacy`).

## Where the data lives

| Data                                                 | Where                          | Contains                                             |
| ---------------------------------------------------- | ------------------------------ | ---------------------------------------------------- |
| Funnel events, feature chips, feedback rating counts | Plausible (custom events)      | event name, short-code props, `ref`                  |
| Feedback text, leak ids shown                        | Formspree (`form: "feedback"`) | rating, optional text (max 500), leak ids, lang, ref |
| Update sign-ups                                      | Formspree (`form: "updates"`)  | email or +91 number, consent, lang, ref              |

Every analytics event has a `ref` prop: the `?ref=` code of the link the visitor arrived on
(kept for the browser tab's session), or `none`.

## Setup in Plausible (one time)

1. Site settings → Goals → add custom event goals:
   `pageview` (built in), `upload_started`, `upload_failed`, `report_viewed`, `card_generated`,
   `card_shared`, `feedback_submitted`, `feature_requested`, `updates_signup`, `language_toggled`.
2. Site settings → Custom properties: add `ref`, `source`, `reason`, `trips`, `size`, `amounts`,
   `rating`, `feature`, `channel`, `to`.
3. Funnels → new funnel "Beta core" with steps, in order:
   1. Visit: pageview on `/`
   2. `upload_started`
   3. `report_viewed`
   4. `card_generated`
   5. `card_shared`

## The funnel

```
visit ─▶ upload_started ─▶ report_viewed ─▶ card_generated ─▶ card_shared
```

| Step          | Event             | Tells you                   | Watch for                                                 |
| ------------- | ----------------- | --------------------------- | --------------------------------------------------------- |
| Visit         | `pageview` on `/` | reach of each channel       | —                                                         |
| Tries it      | `upload_started`  | landing page convinces      | low → headline, trust, "how to download"                  |
| Gets a report | `report_viewed`   | the file works              | gap vs. `upload_started` = parse failures                 |
| Makes a card  | `card_generated`  | the report is worth showing | —                                                         |
| Shares it     | `card_shared`     | virality                    | only fires where the OS share sheet works (mostly phones) |

Read the step-to-step conversion, not just totals. Key ratios:

- **Upload rate** = `upload_started` / visits to `/`
- **Success rate** = `report_viewed` / `upload_started`. For the reasons behind failures, break
  `upload_failed` down by `reason` (`pnl_report` and `not_csv` mean users picked the wrong
  download; `unknown_format` may mean a new Zerodha layout: ask for a sample).
- **Share rate** = `card_shared` / `report_viewed` (the growth loop)
- **Demo share** = `upload_started` with `source=demo` / all `upload_started`. High demo usage
  with low file usage means people are curious but don't trust uploading.

## Break everything down by `ref`

In Plausible, filter the funnel by the custom property `ref` (or open Properties → `ref` on
each goal). Use one code per placement so you can compare them:

| Channel            | Example link                        |
| ------------------ | ----------------------------------- |
| Telegram group 1   | `https://<domain>/?ref=tg_group1`   |
| Instagram reel 12  | `https://<domain>/?ref=reel_12`     |
| X / Twitter thread | `https://<domain>/?ref=x_thread_03` |
| WhatsApp forward   | `https://<domain>/?ref=wa_fwd`      |

Codes are lowercased; only `a-z 0-9 _ -`, max 32 chars; anything else counts as `none`.
Compare channels on **report_viewed per visit** and **card_shared per report**, not on visits.
`ref=none` is direct traffic plus visitors from shared cards (the card shows the bare domain).

## Feedback and feature demand

- **Feedback** (`feedback_submitted`, prop `rating`: `yes` / `partly` / `wrong`): accuracy as
  users see it. Target: `wrong` under 15% of ratings. For why, read the Formspree entries; the
  `leaks` field shows which leaks that user saw, so you can look for one leak drawing `wrong`.
- **Feedback rate** = `feedback_submitted` / `report_viewed`.
- **Feature chips** (`feature_requested`, prop `feature`): counted once per chip per visit.
  Rank by unique visitors, and normalise by `report_viewed` when comparing weeks.
- **Update sign-ups** (`updates_signup`, prop `channel`): the contacts themselves are only in
  Formspree. Export from there; never join them with anything else.

## Weekly beta review (suggested)

1. Funnel conversion per step, overall and for the top 3 `ref` codes.
2. `upload_failed` by `reason`.
3. Rating split and Formspree feedback text (look for repeated complaints about one leak).
4. Feature-chip ranking.
5. New update sign-ups.

## Limits

- No pageviews or events if analytics is blocked (ad blockers): treat numbers as a lower bound.
- `card_shared` can't see shares made after a "Download" (e.g. posting the saved PNG by hand).
- One visitor can rate more than once if they reload; Plausible dedupes by its daily visitor hash,
  Formspree does not.
