# zerodha_pnl_report.csv (SYNTHETIC)

Hand-made data. The headers are **guessed** from memory of the Zerodha Console P&L report;
replace them with a real export's headers when available.

**What it tests:** a P&L report uploaded instead of a tradebook is detected as `zerodha_pnl`,
and the user sees: "Ye P&L report lag raha hai. Console → Reports → Tradebook se F&O CSV
download karke upload karo."
