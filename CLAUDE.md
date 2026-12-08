# TradeKundli

TradeKundli is a free web tool for Indian F&O traders. A trader uploads their broker tradebook CSV and instantly gets a "Trade Kundli": a report showing where their money leaks (revenge trades, bad hours, expiry-day OTM buying, holding losers, overtrading, charges drag), each with a rupee impact. Tagline: "Apne trades ki kundli dekho."

## Non-negotiable rules

- PRIVACY: all CSV parsing and calculation happens in the browser. Trade data must NEVER be sent to any server, API, analytics tool, or logged to a remote service. No fetch/XHR with trade data, ever.
- No login in the MVP. No database. Static site only.
- Not investment advice. Never generate buy/sell recommendations. Insights describe past behaviour only.
- Money is in INR. Use integer paise internally (or a decimal library) for all money math. Never use floating point for summed money. Display with Indian grouping (₹1,23,456.78).
- Timezone is Asia/Kolkata (IST). Market hours 09:15–15:30.
- Do not add Claude or any AI as co-author/contributor in commits, PRs, or code comments.

## Stack

- Next.js (App Router) + TypeScript (strict), static export (`output: 'export'`)
- Tailwind CSS
- Papa Parse for CSV (worker mode for large files)
- Vitest for unit tests; every pure function in `src/lib` has tests
- Recharts for charts, html-to-image for the share card
- pnpm

## Structure

- `src/lib/parsers/` broker CSV parsers -> common `RawTrade`
- `src/lib/symbols/` F&O symbol parsing
- `src/lib/matching/` FIFO round-trip matching
- `src/lib/charges/` charges engine + dated rate config
- `src/lib/leaks/` one file per leak detector
- `src/lib/report/` builds the final `KundliReport`
- `src/app/` UI only; no business logic in components
- `fixtures/` anonymised sample CSVs (gitignored if real; commit only synthetic ones)

## Working style

- Plan before coding. List files you will create or change.
- Small pure functions, tested. Run `pnpm test` and `pnpm build` before saying a milestone is done.
- If a broker CSV format is unclear, stop and ask me for a sample instead of guessing.
- At the end of each milestone, print a short checklist of what I should verify manually.
