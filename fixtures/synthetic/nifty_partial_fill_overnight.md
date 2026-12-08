# nifty_partial_fill_overnight.csv (SYNTHETIC)

Hand-made data with no real trades. Column layout assumes the Zerodha Console tradebook.

**What it tests:**

1. **Partial fill:** one buy order (`SYN-O-0101`, 150 qty) fills as two trade rows
   (`SYN-T-0101` 75 @ 110.00 and `SYN-T-0102` 75 @ 110.05) with the same `order_id`
   and different `trade_id`s, one second apart. They must group as one order (one
   "entry decision") but keep separate prices for FIFO.
2. **Partial exit + overnight carry:** 75 qty sold the same day at 15:05, and the
   remaining 75 is carried overnight and sold the next morning (Fri 2025-12-05 09:16:40).
   The second round trip is *not* intraday and must not be treated as one.

Expected matching (M2): a round trip is one flat-to-flat cycle, so this is **one round trip**
(LONG 150, 4 legs). FIFO pairs the lots like this:

| Entry lot | Matched exit | Qty | Gross P&L |
|---|---|---|---|
| 110.00 (12-04 14:10:05) | 118.00 (12-04 15:05:00) | 75 | +₹600.00 |
| 110.05 (12-04 14:10:06) | 95.50 (12-05 09:16:40) | 75 | −₹1,091.25 |

- Round trip: entry 12-04 14:10:05, exit 12-05 09:16:40, `isIntraday: false`.
- Expected net gross P&L (before charges): **−₹491.25**
- Expected: 0 open positions at end of file.
- Charges: the exit on 12-05 is a separate trading day, so per-day charges (if any)
  fall on two dates.
