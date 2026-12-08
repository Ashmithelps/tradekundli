# nifty_intraday_simple.csv (SYNTHETIC)

Hand-made data with no real trades. Column layout assumes the Zerodha Console tradebook
(to be confirmed against a real file, see docs/csv-notes.md).

**What it tests:** the happy path. 6 rows = 3 clean intraday round trips on one day
(Thu 2025-12-04), all NIFTY weekly options expiring Tue 2025-12-09, lot size 75.
Every order fills in a single trade, and each buy is fully closed by one sell.

| # | Symbol | Qty | Buy | Sell | Expected gross P&L |
|---|---|---|---|---|---|
| 1 | NIFTY25D0926000CE | 75 | 120.50 @ 09:20:15 | 135.00 @ 09:45:02 | +₹1,087.50 |
| 2 | NIFTY25D0925900PE | 150 | 98.00 @ 10:30:10 | 80.25 @ 11:05:44 | −₹2,662.50 |
| 3 | NIFTY25D0926100CE | 75 | 64.10 @ 13:15:00 | 70.05 @ 14:50:30 | +₹446.25 |

- Expected net gross P&L (before charges): **−₹1,128.75**
- Expected: 3 round trips, 2 winners, 1 loser, 0 open positions.
- Symbol parsing: weekly format `NIFTY` + `25` (YY) + `D` (Dec) + `09` (DD) + strike + `CE`/`PE`.
