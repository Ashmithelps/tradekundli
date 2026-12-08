# zerodha_bad_rows.csv (SYNTHETIC)

Hand-made data with no real trades. Tests that the parser **skips bad rows with a reason
instead of throwing**, and that recoverable problems are warnings.

10 data rows → **4 trades parsed, 6 errors, 2 warnings**.

| File row | Problem | Expected |
|---|---|---|
| 2 | `order_execution_time` blank | warning; parsed with 09:15 IST |
| 3 | price `abc` | error, skipped |
| 4 | trade_type `short` | error, skipped |
| 5 | quantity `0` | error, skipped |
| 6 | trade_id blank | error, skipped |
| 7 | valid | parsed |
| 8 | duplicate of row 7's trade_id | error, skipped |
| 9 | trade_date `2025-02-30` (not a real date) | error, skipped |
| 10 | uppercase `BUY`, space-separated timestamp | parsed, 10:00:00 IST |
| 11 | expiry_date `soon` | warning; parsed without expiryDate |
