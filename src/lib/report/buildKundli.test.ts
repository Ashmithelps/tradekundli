import { describe, expect, it } from "vitest";
import type { Leak, LeakDetector } from "../leaks";
import { fillers, trip } from "../leaks/testkit";
import { buildKundli, computeStats, kundliScore } from "./buildKundli";

describe("computeStats", () => {
  // Exit order: +3000, -5000, +1000, -2000, +4000 -> cumulative 3000, -2000, -1000, -3000, 1000
  // peak 3000, trough -3000 -> max drawdown 6000.
  const trips = [
    trip({
      net: 3000,
      charges: 100,
      kind: "CE",
      entry: "2025-12-01 09:30",
      exit: "2025-12-01 10:00",
    }),
    trip({
      net: -5000,
      charges: 100,
      kind: "CE",
      entry: "2025-12-01 10:30",
      exit: "2025-12-01 11:00",
      openedOnExpiryDay: true,
    }),
    trip({
      net: 1000,
      charges: 100,
      kind: "PE",
      entry: "2025-12-02 09:30",
      exit: "2025-12-02 10:00",
    }),
    trip({
      net: -2000,
      charges: 100,
      kind: "PE",
      entry: "2025-12-02 10:30",
      exit: "2025-12-02 11:00",
    }),
    trip({
      net: 4000,
      charges: 100,
      kind: "FUT",
      entry: "2025-12-03 09:30",
      exit: "2025-12-03 10:00",
    }),
  ];
  const s = computeStats(trips);

  it("totals and averages", () => {
    expect(s).toMatchObject({
      netPnlPaise: 1000,
      grossPnlPaise: 1500,
      totalChargesPaise: 500,
      totalTrips: 5,
      winRate: 0.6,
      avgWinPaise: 2667,
      avgLossPaise: -3500,
      expectancyPaise: 200,
      maxDrawdownPaise: 6000,
    });
  });

  it("best/worst day, CE vs PE, expiry vs other", () => {
    expect(s.bestDay).toEqual({ date: "2025-12-03", netPnlPaise: 4000, trips: 1 });
    expect(s.worstDay).toEqual({ date: "2025-12-01", netPnlPaise: -2000, trips: 2 });
    expect([s.ceNetPnlPaise, s.peNetPnlPaise]).toEqual([-2000, -1000]);
    expect([s.expiryDayNetPnlPaise, s.otherDayNetPnlPaise]).toEqual([-5000, 6000]);
    expect(s.turnoverPaise).toBe(5 * 75 * 20000);
  });

  it("handles empty input", () => {
    expect(computeStats([])).toMatchObject({
      totalTrips: 0,
      winRate: 0,
      maxDrawdownPaise: 0,
      bestDay: null,
      worstDay: null,
    });
  });
});

describe("kundliScore", () => {
  it("loses 10 points per 1% of turnover", () => {
    // ₹30,000 leaked on ₹10,00,000 turnover = 3% -> 70
    expect(kundliScore(3_000_000, 100_000_000)).toEqual({ score: 70, penalty: 30 });
    expect(kundliScore(0, 100)).toEqual({ score: 100, penalty: 0 });
    expect(kundliScore(999, 100)).toEqual({ score: 0, penalty: 100 });
    expect(kundliScore(5, 0)).toEqual({ score: 100, penalty: 0 });
  });
});

describe("buildKundli", () => {
  const trips = [
    ...fillers(8),
    trip({ id: "A", net: -3000, entry: "2025-12-04 10:00", exit: "2025-12-04 10:10" }),
    trip({ id: "B", net: -2000, entry: "2025-12-04 11:00", exit: "2025-12-04 11:10" }),
    trip({ id: "C", net: 500, entry: "2025-12-04 12:00", exit: "2025-12-04 12:10" }),
  ];
  const fake =
    (id: string, evidence: string[], impactPaise: number): LeakDetector =>
    () =>
      ({
        id,
        title: { en: id, hi: id },
        summary: { en: id, hi: id },
        impactPaise,
        occurrences: evidence.length,
        evidence,
        severity: "low",
        confidence: "low",
      }) satisfies Leak;

  it("sorts leaks by impact and de-duplicates overlapping evidence", () => {
    const r = buildKundli(trips, {
      detectors: [fake("x", ["A", "B"], 5000), fake("y", ["B", "C"], 1500), () => null],
    });
    expect(r.leaks.map((l) => l.id)).toEqual(["x", "y"]);
    // Union {A, B, C}: -3000 - 2000 + 500 = -4500 -> 4500, not 5000 + 1500.
    expect(r.uniqueLeakImpactPaise).toBe(4500);
    expect(r.uniqueLeakTripCount).toBe(3);
  });

  it("runs the real detectors without crashing on empty input", () => {
    const r = buildKundli([]);
    expect(r.leaks).toEqual([]);
    expect(r.score).toBe(100);
  });
});
