import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { trip } from "../leaks/testkit";
import { parseCsvText } from "../parsers/csv";
import { processTable } from "../pipeline";
import { cumulativeSeries, slotSeries } from "./generate";

const table = (f: string) =>
  parseCsvText(readFileSync(join(process.cwd(), "fixtures/synthetic", f), "utf8"));

describe("series", () => {
  const trips = [
    trip({ net: 500, entry: "2025-12-04 09:20", exit: "2025-12-04 09:40" }),
    trip({ net: -1500, entry: "2025-12-04 09:30", exit: "2025-12-04 09:35" }),
    trip({ net: 300, entry: "2025-12-04 13:20", exit: "2025-12-04 13:40" }),
    trip({ net: 999, entry: "2025-12-04 08:00", exit: "2025-12-04 09:16" }), // pre-open: no slot
  ];
  it("cumulative net in exit order", () => {
    expect(cumulativeSeries(trips).map((p) => p.cumNetPnlPaise)).toEqual([999, -501, -1, 299]);
  });
  it("slot totals in time order", () => {
    expect(slotSeries(trips, 30)).toEqual([
      { label: "09:15–09:45", netPnlPaise: -1000, trips: 2 },
      { label: "13:15–13:45", netPnlPaise: 300, trips: 1 },
    ]);
  });
});

describe("processTable / generateReport", () => {
  it("builds a full report for the demo month with every leak", () => {
    const r = processTable("demo_month.csv", table("demo_month.csv"), "2026-12-04");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const rep = r.report;
    expect(rep.hasEnoughTripsForLeaks).toBe(true);
    expect(rep.leaks.map((l) => l.id).sort()).toEqual(
      [
        "bad_hours",
        "charges_drag",
        "expiry_otm",
        "holding_losers",
        "overtrading",
        "revenge",
      ].sort(),
    );
    expect(rep.series.cumulative.at(-1)!.cumNetPnlPaise).toBe(rep.stats.netPnlPaise);
    expect(rep.series.slots.reduce((a, s) => a + s.netPnlPaise, 0)).toBe(rep.stats.netPnlPaise);
    expect(rep.period).toEqual({ from: "2025-11-05", to: "2025-12-16" });
  });

  it("small file: no leaks, but stats and a period", () => {
    const r = processTable("x.csv", table("nifty_intraday_simple.csv"), "2026-12-04");
    expect(r.ok && r.report.hasEnoughTripsForLeaks).toBe(false);
    expect(r.ok && r.report.leaks).toEqual([]);
    expect(r.ok && r.report.stats.totalTrips).toBe(3);
  });

  it("expired fixture: notes list symbols held to expiry", () => {
    const r = processTable("x.csv", table("nifty_expired_worthless.csv"), "2026-12-04");
    expect(r.ok && r.report.notes.heldToExpiry.sort()).toEqual([
      "NIFTY25D0925800PE",
      "NIFTY25D0926500CE",
    ]);
  });

  it("maps format problems to codes", () => {
    expect(processTable("p.csv", table("zerodha_pnl_report.csv"), "2026-12-04")).toMatchObject({
      ok: false,
      problem: "pnl_report",
    });
    const onlyBad = parseCsvText(
      "symbol,trade_date,exchange,segment,trade_type,quantity,price,trade_id,order_id\nX,bad,NFO,FO,buy,1,1,T,O\n",
    );
    expect(processTable("b.csv", onlyBad, "2026-12-04")).toMatchObject({
      ok: false,
      problem: "no_valid_trades",
    });
  });

  it("only-open positions: no round trips, open list filled", () => {
    const t = parseCsvText(
      "symbol,trade_date,exchange,segment,trade_type,quantity,price,trade_id,order_id,order_execution_time\nNIFTY24DECFUT,2026-12-03,NFO,FO,buy,75,24000,T1,O1,10:00:00\n",
    );
    const r = processTable("o.csv", t, "2026-12-04");
    expect(r.ok && r.report.roundTrips).toEqual([]);
    expect(r.ok && r.report.openPositions).toHaveLength(1);
    expect(r.ok && r.report.period).toBeNull();
  });
});
