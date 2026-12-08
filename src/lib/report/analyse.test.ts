import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvText } from "../parsers/csv";
import { parseZerodhaTradebook } from "../parsers/zerodha";
import { analyseTrades } from "./analyse";

const load = (f: string) =>
  parseZerodhaTradebook(
    parseCsvText(readFileSync(join(process.cwd(), "fixtures/synthetic", f), "utf8")).rows,
  ).trades;

describe("analyseTrades", () => {
  it("nifty_intraday_simple: gross, charges, net", () => {
    const a = analyseTrades(load("nifty_intraday_simple.csv"), "2026-12-04");
    expect(a.totals).toEqual({
      grossPnlPaise: -112875,
      roundTripChargesPaise: 20711,
      allChargesPaise: 20711,
      netPnlPaise: -133586,
      winners: 2,
      losers: 1,
      closedByExpiry: 0,
    });
  });

  it("charges reconcile: round trips + open = all charges", () => {
    for (const f of [
      "nifty_partial_fill_overnight.csv",
      "nifty_expired_worthless.csv",
      "zerodha_bad_rows.csv",
    ]) {
      const a = analyseTrades(load(f), "2026-12-04");
      expect(a.totals.roundTripChargesPaise + a.openPositionChargesPaise).toBe(
        a.totals.allChargesPaise,
      );
      expect(a.totals.netPnlPaise).toBe(a.totals.grossPnlPaise - a.totals.roundTripChargesPaise);
    }
  });
});
