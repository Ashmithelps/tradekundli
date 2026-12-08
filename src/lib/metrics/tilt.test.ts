import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { NetRoundTrip } from "../charges";
import { trip, type TripSpec } from "../leaks/testkit";
import { parseCsvText } from "../parsers/csv";
import { processTable } from "../pipeline";
import { classifyTrips, tilt, tripSizePaise } from ".";

function fixtureTrips(file: string) {
  const text = readFileSync(join(process.cwd(), "fixtures/synthetic", file), "utf8");
  const r = processTable(file, parseCsvText(text), "2026-12-08");
  if (!r.ok) throw new Error(r.problem);
  return r.report.roundTrips;
}

const d = "2025-12-04";
/** Option trip with size = qty × avgEntry paise. */
const t = (spec: Partial<TripSpec> & { net: number; entry: string; exit: string }): NetRoundTrip =>
  trip({
    qty: 75,
    avgEntry: 10000,
    ...spec,
    entry: `${d} ${spec.entry}`,
    exit: `${d} ${spec.exit}`,
  });

describe("tilt on fixtures", () => {
  it("01_revenge_trader.csv: 25 after-loss, 30 baseline, size ratio ≈ 1.73, high", () => {
    const x = tilt(fixtureTrips("01_revenge_trader.csv"));
    expect(x.afterLoss.trades).toBe(25);
    expect(x.baseline.trades).toBe(30);
    expect(Math.abs(x.sizeRatio! - 1.73)).toBeLessThanOrEqual(0.1);
    expect(x.level).toBe("high");
    expect(x.examples).toHaveLength(3);
    expect(x.futuresExcluded).toBe(0);
  });

  it("02_expiry_gambler.csv: about 7 after-loss trips, size ratio ≈ 1.3 (level not asserted)", () => {
    const x = tilt(fixtureTrips("02_expiry_gambler.csv"));
    expect(Math.abs(x.afterLoss.trades - 7)).toBeLessThanOrEqual(2);
    expect(Math.abs(x.sizeRatio! - 1.3)).toBeLessThanOrEqual(0.1);
  });

  it("03_disciplined_trader.csv: one trade a day, so not enough data", () => {
    const x = tilt(fixtureTrips("03_disciplined_trader.csv"));
    expect(x.afterLoss.trades).toBe(0);
    expect(x.level).toBe("not_enough_data");
    expect(x.sizeRatio).toBeNull();
    expect(x.examples).toEqual([]);
  });
});

describe("tilt rules", () => {
  it("a trip that opens BEFORE the losing trip closes is never after-loss", () => {
    const loss = t({ id: "L", net: -500, entry: "10:00", exit: "10:30" });
    const overlap = t({ id: "O", net: 100, entry: "10:20", exit: "10:40" });
    const atClose = t({ id: "A", net: 100, entry: "10:30", exit: "10:50" });
    const c = classifyTrips([loss, overlap, atClose]);
    const byId = Object.fromEntries(c.map((x) => [x.trip.id, x]));
    expect(byId.O!.afterLoss).toBe(false);
    expect(byId.O!.gapMin).toBeNull(); // nothing had closed yet that day
    expect(byId.A!.afterLoss).toBe(true);
    expect(byId.A!.gapMin).toBe(0);
  });

  it("only the MOST RECENT close counts, and only on the same day", () => {
    const loss = t({ id: "L", net: -500, entry: "09:30", exit: "10:00" });
    const win = t({ id: "W", net: 500, entry: "10:05", exit: "10:20" });
    const next = t({ id: "N", net: 100, entry: "10:30", exit: "10:40" });
    const tomorrow = trip({ id: "T", net: 1, entry: "2025-12-05 09:20", exit: "2025-12-05 09:30" });
    const c = Object.fromEntries(
      classifyTrips([loss, win, next, tomorrow]).map((x) => [x.trip.id, x]),
    );
    expect(c.W!.afterLoss).toBe(true);
    expect(c.N!.afterLoss).toBe(false); // last close before it was a win
    expect(c.N!.gapMin).toBe(10);
    expect(c.T!.afterLoss).toBe(false); // previous day's loss doesn't count
  });

  it("size is exact premium from the opening legs", () => {
    const x = t({ net: 0, entry: "10:00", exit: "10:10", qty: 50, avgEntry: 12345 });
    expect(tripSizePaise(x)).toBe(50 * 12345);
  });

  it("futures are never mixed into option medians", () => {
    const trips: NetRoundTrip[] = [];
    // 6 days: a small losing option trip, then a 2× bigger option trip; plus a huge future each day.
    for (let i = 1; i <= 6; i++) {
      const day = `2025-11-0${i}`;
      trips.push(
        trip({ net: -100, entry: `${day} 09:30`, exit: `${day} 09:40`, qty: 75, avgEntry: 10000 }),
        trip({ net: 100, entry: `${day} 09:50`, exit: `${day} 10:00`, qty: 150, avgEntry: 10000 }),
        trip({
          net: 100,
          entry: `${day} 10:30`,
          exit: `${day} 10:40`,
          kind: "FUT",
          qty: 75,
          avgEntry: 2_400_000,
        }),
      );
    }
    const x = tilt(trips);
    // After-loss: the 6 bigger option trips. Baseline: 6 first-of-day option trips + 6 futures.
    expect(x.afterLoss.trades).toBe(6);
    expect(x.baseline.trades).toBe(12);
    expect(x.afterLoss.sizedTrades).toBe(6);
    expect(x.baseline.sizedTrades).toBe(6);
    expect(x.baseline.medianSizePaise).toBe(750000);
    expect(x.afterLoss.medianSizePaise).toBe(1500000);
    expect(x.sizeRatio).toBe(2);
    expect(x.level).toBe("high");
    expect(x.futuresExcluded).toBe(6);
  });

  it("levels by size ratio, and not_enough_data below 5 in a group", () => {
    const make = (afterQty: number, days = 6) => {
      const out: NetRoundTrip[] = [];
      for (let i = 1; i <= days; i++) {
        const day = `2025-11-0${i}`;
        out.push(
          trip({ net: -100, entry: `${day} 09:30`, exit: `${day} 09:40`, qty: 100 }),
          trip({ net: 100, entry: `${day} 09:50`, exit: `${day} 10:00`, qty: afterQty }),
        );
      }
      return out;
    };
    expect(tilt(make(105)).level).toBe("steady");
    expect(tilt(make(115)).level).toBe("some");
    expect(tilt(make(130)).level).toBe("high");
    expect(tilt(make(200, 4)).level).toBe("not_enough_data");
  });

  it("examples: the 3 biggest after-loss trips", () => {
    const trips: NetRoundTrip[] = [];
    [120, 300, 90, 200, 150].forEach((q, i) => {
      const day = `2025-11-0${i + 1}`;
      trips.push(
        trip({ net: -100, entry: `${day} 09:30`, exit: `${day} 09:40`, qty: 100 }),
        trip({ id: `X${q}`, net: 100, entry: `${day} 09:50`, exit: `${day} 10:00`, qty: q }),
      );
    });
    expect(tilt(trips).examples).toEqual(["X300", "X200", "X150"]);
  });

  it("no trips: empty groups, no NaN", () => {
    const x = tilt([]);
    expect(x.level).toBe("not_enough_data");
    expect(x.afterLoss).toEqual({
      trades: 0,
      medianSizePaise: null,
      sizedTrades: 0,
      medianGapMin: null,
      winRate: 0,
      netPaise: 0,
    });
  });
});
