# CSV notes

<!-- BEGIN GENERATED (scripts/inspect.ts) -->

## Generated summary (fixtures/anon/)

_No CSV files found in `fixtures/anon/`. Run `pnpm anonymise` after placing real tradebooks in `fixtures/real/`._

<!-- END GENERATED -->

> How to refresh: put real tradebooks in `fixtures/real/` (gitignored), then run
> `pnpm anonymise && pnpm inspect`. Only the block between the GENERATED markers is rewritten.

## Status

**No real broker CSV has been inspected yet.** `fixtures/real/` is empty, so none of the column
names above come from real data yet. The synthetic fixtures in `fixtures/synthetic/` _assume_ the
Zerodha Console tradebook layout:

`symbol, isin, trade_date, exchange, segment, series, trade_type, auction, quantity, price, trade_id, order_id, order_execution_time, expiry_date`

That layout must be confirmed (or corrected) against a real export before M1 parser work starts.

## Open questions

1. **Which broker(s) first?** Is the MVP Zerodha-only, or also Upstox / Angel One / Groww / Dhan? Each
   needs its own real sample. Is the assumed Zerodha column list above correct?
2. **Date format:** is `trade_date` ISO `YYYY-MM-DD`, or `DD-MM-YYYY` / `DD/MM/YYYY`? Does Excel
   re-saving change it (a common cause of `DD/MM/YY`)?
3. **Time format:** is `order_execution_time` a full ISO timestamp (`2025-12-04T09:20:15`), a bare
   `HH:MM:SS`, or blank for some rows? Does it carry an offset, or is it always implicit IST? Are
   there rows outside 09:15–15:30 (e.g. exercise/assignment/expiry settlement entries)?
4. **Partial fills:** do they show up as several rows with the same `order_id` and different
   `trade_id`s (assumed), or does the export pre-aggregate them into one row per order?
5. **Expiry column:** is `expiry_date` always present and filled for F&O rows, or must expiry be
   derived from the symbol? If both exist, which one wins when they disagree?
6. **Weekly vs monthly symbol formats:** confirm weekly = `NIFTY25D0926000CE` (YY + month code
   `1–9/O/N/D` + DD) and monthly = `NIFTY25DEC26000CE` (YY + MMM). Are futures always
   `NIFTY25DECFUT`? How do stock names with `&` or `-` (e.g. `M&M`, `BAJAJ-AUTO`) and BSE
   contracts (SENSEX/BANKEX on BFO) look?
7. **Quantity units:** is `quantity` in units (75) or lots (1)? The assumed export uses units with
   6 decimals (`75.000000`).
8. **`trade_type` values:** lowercase `buy`/`sell`, or `BUY`/`SELL` / `B`/`S`?
9. **Segment/exchange values:** `FO`/`NFO` assumed. What about BSE F&O (`BFO`), currency, and
   commodity rows? Should non-equity-F&O rows be ignored or rejected?
10. **Expiry/exercise rows:** how do ITM options settled at expiry appear: as a trade row at
    price 0 / settlement price, or not at all? (This affects "holding losers to expiry" and the P&L.)
11. **File shape:** is there a preamble (client ID, name, date range) above the header row, a BOM, or
    a totals/footer row? Is it CSV only, or sometimes XLSX? Is one file per financial year the norm?
12. **Price precision:** are prices always 2 decimals on a 0.05 tick, or can the export show more
    decimals (e.g. average prices)?

## Anonymiser notes

- Strikes inside `symbol` are **not** shifted, only the `price`-like columns. That keeps symbols
  parseable, but strike + timestamp can still hint at the real trade. Treat `fixtures/anon/` as
  private too; it is gitignored.
- Fake IDs are stable across all files within one run (`T000001`, `O000001`, …), but they change
  between runs.

## M1 parser decisions (`src/lib/parsers/zerodha.ts`)

Built on the **assumed** layout above, as agreed. The column names all live in
`ZERODHA_TRADEBOOK_COLUMNS`, the one place to change once a real file is checked.

- **Detection:** a tradebook needs `symbol, trade_date, exchange, segment, trade_type, quantity,
price, trade_id, order_id`. `order_execution_time` and `expiry_date` are optional. Headers are
  matched ignoring case, spaces and BOM.
- **P&L report detection** uses guessed header hints (`P&L`, `realized`, `profit`, `buy value`,
  `turnover`, `statement`, …). It needs a real P&L / tax P&L export to confirm.
- **Errors** (the row is skipped): missing symbol / trade_id / order_id; side not buy/sell/B/S;
  quantity not a positive whole number; price not a valid amount (or more than 2 non-zero
  decimals); invalid trade_date; unreadable execution time; duplicate trade_id.
- **Warnings** (the row is kept): missing execution time → 09:15 IST; unreadable expiry_date →
  dropped; the execution time's date differs from trade_date → trade_date wins.
- **Timestamps:** `trade_date` + the time part of `order_execution_time`, written as `+05:30`. If the
  time has an explicit offset or `Z`, it is converted to IST first.
- **`sourceRow`:** the header is row 1 and the first data row is row 2. Blank lines are skipped, so a
  file with blank lines in the middle would show shifted row numbers.
- Not filtered yet: non-F&O rows (e.g. EQ segment) are parsed like any other.

## M2 matching decisions (`src/lib/matching/fifo.ts`, `src/lib/symbols/parseFnoSymbol.ts`)

- **Round trip = one flat-to-flat position cycle per symbol.** Scale-ins and partial exits stay in
  one round trip, and exits are matched to entry lots FIFO. A trade that crosses zero is split: it
  closes the cycle and opens an opposite one.
- **Data ends mid-cycle:** the matched part is a round trip, and the unmatched lots go to
  `openPositions`, excluded from P&L.
- **Expired options:** an option still open whose expiry is strictly before `asOf` (the UI uses
  today's IST date) is closed at ₹0 on expiry day 15:30 IST (`closedByExpiry`). This assumes OTM
  expiry. ITM settlement rows (open question 10) are still unknown.
- **Futures past expiry are not auto-closed** because the settlement price is unknown. They stay
  open with `pastExpiry: true` and a warning.
- **Expiry source priority:** CSV `expiry_date` > date encoded in a weekly symbol > last Tuesday of
  the month for monthly symbols (`expiryApprox: true`; the weekday is
  `MONTHLY_EXPIRY_FALLBACK_WEEKDAY`).
- **Unknown symbols** are still matched (P&L does not depend on the symbol) but get no expiry
  handling and raise a warning.

## M3 charges decisions (`src/lib/charges/`)

- **Source:** https://zerodha.com/charges, F&O table, read 2026-12-04. The page shows **no
  effective-from dates**, so the one rate set is marked `effectiveFromConfirmed: false` with
  `effectiveFrom: 2026-12-04`. Trades before that date use these rates and are flagged as
  approximate in the UI. Historical rate sets still need confirmed sources and dates.
- **Orders:** fills are grouped by `order_id` (plus symbol and side), giving one brokerage per
  executed order. Exchange: `BFO`/`BSE` → BSE rates, everything else → NSE.
- **Rounding:** each component is rounded half-up to the paisa per order. GST is 18% of the rounded
  brokerage + exchange txn + SEBI. Contract notes may differ by a few paise.
- **Allocation:** each order's total is split across the round trips (and open positions) that
  used its fills, by quantity, with largest-remainder rounding so the totals reconcile exactly.
- **Not computed:** STT on exercised options, brokerage on expired/exercised/assigned contracts
  (the page says Zerodha charges it), DP charges, call & trade (₹50/order), NSE IPFT
  (₹0.01/crore), and debit-balance and delayed-payment charges. Synthetic expiry closes carry no
  charges.
- Non-F&O symbols (EQ or unparseable) get no charges and raise a warning.

## Charge-rate history research (2026-12-04): DRAFT, not yet in `rates.ts`

The NSE archive PDFs (nsearchives.nseindia.com) timed out on every fetch from this environment.
`zerodha.com/charge-list` now redirects to `/charges`, which has no history. Status of each value:

| From         | Item                                    | Value                                         | Source                                                      | Status                                                                                  |
| ------------ | --------------------------------------- | --------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| ≤ 2024-03-15 | NSE txn futures / options               | 0.00190% / 0.05%                              | Zerodha bulletin 373933 ("current" as of 15 Mar 2024)       | confirmed as current at that date; start date unknown                                   |
| 2024-04-01   | NSE txn futures / options               | 0.00188% / 0.0495%                            | Zerodha bulletin 373933 (cites NSE FA61137)                 | confirmed (Zerodha)                                                                     |
| 2024-10-01   | NSE txn futures / options               | 0.00173% / 0.03503%                           | Zerodha bulletin 391488 (cites NSE FA64232)                 | **conflict**, see below                                                                 |
| 2024-10-01   | BSE txn options (futures 0)             | 0.0495% → 0.0325%                             | Zerodha bulletin 391488                                     | **conflict** for the old value (news says BSE used a tiered Sensex-options slab before) |
| 2024-10-01   | STT futures / options (sell)            | 0.0125% → 0.02% / 0.0625% → 0.1%              | Zerodha bulletin 391488 (cites NSE FATAX63809)              | confirmed (Zerodha); start of the old rates not sourced                                 |
| 2026-03-01   | NSE txn futures / options               | ₹183 / ₹3,553 per crore (0.00183% / 0.03553%) | NSE FA73061 (search-engine text only; PDF not readable)     | unconfirmed                                                                             |
| 2026-04-01   | STT futures / options (sell); exercised | 0.02→0.05% / 0.10→0.15%; 0.125→0.15%          | Zerodha bulletin 445377; NSE FATAX/73524 (PDF not readable) | confirmed (Zerodha)                                                                     |
| 2020-07-01   | Stamp futures / options (buy)           | 0.002% / 0.003%                               | Zerodha bulletin 259741                                     | confirmed                                                                               |
| —            | SEBI fee                                | ₹10 / crore                                   | NSE 2019 regulations notice (search text only)              | unconfirmed start date                                                                  |
| —            | GST                                     | 18% on brokerage + txn + SEBI                 | zerodha.com/charges (undated)                               | undated                                                                                 |

**The Oct 2024 → Feb 2026 conflict:** Zerodha's 391488 table says NSE txn = 0.00173% / 0.03503% from
2024-10-01. But FA73061 (Feb 2026) reportedly _rolled back the IPFT contribution "with no change in
overall outflow"_ and set the totals to ₹183 / ₹3,553 per crore. That suggests the amount clients
actually paid from Oct 2024 was already 0.00183% / 0.03553% (txn + IPFT). A Zerodha Z-Connect post
from Oct 2024 also says "0.00183%" in its text, and Upstox lists 0.03553% for Oct 2024–Feb 2026.
