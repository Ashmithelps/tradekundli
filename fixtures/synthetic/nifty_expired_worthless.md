# nifty_expired_worthless.csv (SYNTHETIC)

Hand-made data with no real trades. Neither position has an exit trade, which is how an option
that **expired worthless** looks in a tradebook (assumed; see open question 10 in docs/csv-notes.md).

With `asOf` after 2025-12-09, both are closed at ₹0 on 2025-12-09 15:30 IST (`closedByExpiry: true`):

| Symbol | Direction | Qty | Entry | Exit | Gross P&L | Notes |
|---|---|---|---|---|---|---|
| NIFTY25D0926500CE | SHORT | 75 | 40.00 (12-08 10:02:11) | 0 (12-09 15:30) | +₹3,000.00 | carried overnight; writer keeps premium |
| NIFTY25D0925800PE | LONG | 75 | 12.30 (12-09 13:05:40) | 0 (12-09 15:30) | −₹922.50 | opened on expiry day (OTM lottery buy) |

- Expected total gross P&L: **+₹2,077.50**, 2 round trips, 0 open positions.
- With `asOf` on or before 2025-12-09, both stay open and the total is ₹0.
