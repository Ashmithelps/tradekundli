import { describe, expect, it } from "vitest";
import { DEFAULT_LEAK_CONFIG as config } from "./config";
import {
  ALL_DETECTORS,
  detectBadHours,
  detectChargesDrag,
  detectExpiryOtm,
  detectHoldingLosers,
  detectOvertrading,
  detectRevenge,
  slotLabel,
} from "./index";
import { fillers, trip } from "./testkit";
import { median, percentile } from "./util";

const ctx = { config };

describe("every detector: empty and tiny input", () => {
  const names = ["revenge", "badHours", "expiryOtm", "holdingLosers", "overtrading", "chargesDrag"];
  it.each(ALL_DETECTORS.map((d, i) => [names[i]!, d] as const))("%s", (_, detect) => {
    expect(detect([], ctx)).toBeNull();
    expect(
      detect(
        [trip({ net: -100, entry: "2025-12-04 10:00", exit: "2025-12-04 10:05", charges: 50 })],
        ctx,
      ),
    ).toBeNull();
    // 9 trips (< minTrips 10), all losers on one day in one slot: still null
    const nine = Array.from({ length: 9 }, (_, i) =>
      trip({
        net: -1000,
        entry: `2025-12-04 10:0${i}`,
        exit: `2025-12-04 10:0${i}`,
        charges: 50,
        openedOnExpiryDay: true,
        avgEntry: 500,
      }),
    );
    expect(detect(nine, ctx)).toBeNull();
  });
});

describe("revenge", () => {
  // L loses, closes 10:00. R1 opens 10:10 (10 min later) and loses 3000. R2 opens 10:40, 10 min
  // after R1 (a loss) closed at 10:30, and wins 500. X opens 11:00, 30 min after the last loss: not revenge.
  const trips = [
    ...fillers(8),
    trip({ id: "L", net: -5000, entry: "2025-12-04 09:30", exit: "2025-12-04 10:00" }),
    trip({ id: "R1", net: -3000, entry: "2025-12-04 10:10", exit: "2025-12-04 10:30" }),
    trip({ id: "R2", net: 500, entry: "2025-12-04 10:40", exit: "2025-12-04 10:50" }),
    trip({ id: "X", net: -2000, entry: "2025-12-04 11:00", exit: "2025-12-04 11:30" }),
  ];

  it("finds revenge trips and their exact net loss", () => {
    const leak = detectRevenge(trips, ctx)!;
    expect(leak.evidence).toEqual(["R1", "R2"]);
    expect(leak.impactPaise).toBe(2500);
    expect(leak.occurrences).toBe(2);
    expect(leak.metrics).toMatchObject({ revengeWinRate: 0.5, normalWinRate: 0.8 });
    expect(leak.confidence).toBe("low");
    expect(leak.summary.hi).toContain("₹25.00");
  });

  it("does not link a loss to a trade on the next day", () => {
    const t = [
      ...fillers(8),
      trip({ net: -5000, entry: "2025-12-04 15:00", exit: "2025-12-04 15:25" }),
      trip({ net: -3000, entry: "2025-12-05 09:16", exit: "2025-12-05 09:30" }),
    ];
    expect(detectRevenge(t, ctx)).toBeNull();
  });

  it("respects the configured window", () => {
    const wide = { config: { ...config, revenge: { windowMinutes: 30 } } };
    expect(detectRevenge(trips, wide)!.evidence).toEqual(["R1", "R2", "X"]);
  });
});

describe("badHours", () => {
  // 09:15 slot: 3 trips x -2000. 11:15 slot: 4 x +1000. 13:15 slot: 3 x +500.
  // overall avg = -500/10 = -50; mean |net| = 1150 -> gap needed 575; 09:15 avg -2000 is 1950 below.
  const trips = [
    ...[0, 1, 2].map((i) =>
      trip({ net: -2000, entry: `2025-12-0${i + 1} 09:20`, exit: `2025-12-0${i + 1} 09:40` }),
    ),
    ...[0, 1, 2, 3].map((i) =>
      trip({ net: 1000, entry: `2025-12-0${i + 1} 11:20`, exit: `2025-12-0${i + 1} 11:40` }),
    ),
    ...[0, 1, 2].map((i) =>
      trip({ net: 500, entry: `2025-12-0${i + 1} 13:20`, exit: `2025-12-0${i + 1} 13:40` }),
    ),
  ];

  it("flags the losing slot with exact impact", () => {
    const leak = detectBadHours(trips, ctx)!;
    expect(leak.impactPaise).toBe(6000);
    expect(leak.occurrences).toBe(3);
    expect(leak.metrics).toEqual({ slots: "09:15–09:45" });
  });

  it("ignores slots with too few trips", () => {
    const t = [
      ...fillers(10),
      trip({ net: -9000, entry: "2025-12-04 14:00", exit: "2025-12-04 14:10" }),
    ];
    expect(detectBadHours(t, ctx)).toBeNull();
  });

  it("labels slots", () => {
    expect(slotLabel(0, 30)).toBe("09:15–09:45");
    expect(slotLabel(12, 30)).toBe("15:15–15:30");
  });
});

describe("expiryOtm", () => {
  const trips = [
    ...fillers(5),
    ...[1, 2, 3].map(() =>
      trip({
        net: -1200,
        entry: "2025-12-09 13:00",
        exit: "2025-12-09 15:30",
        openedOnExpiryDay: true,
        avgEntry: 1500,
      }),
    ),
    trip({
      net: -1000,
      entry: "2025-12-09 13:00",
      exit: "2025-12-09 14:00",
      openedOnExpiryDay: true,
      avgEntry: 5000,
    }), // premium too high
    trip({
      net: -500,
      entry: "2025-12-09 13:00",
      exit: "2025-12-09 14:00",
      openedOnExpiryDay: true,
      avgEntry: 1000,
      direction: "SHORT",
    }), // writer
    trip({
      net: -700,
      entry: "2025-12-09 13:00",
      exit: "2025-12-09 14:00",
      openedOnExpiryDay: true,
      avgEntry: 1000,
      kind: "FUT",
    }), // not an option
  ];

  it("counts only cheap LONG options opened on expiry day", () => {
    const leak = detectExpiryOtm(trips, ctx)!;
    expect(leak.occurrences).toBe(3);
    expect(leak.impactPaise).toBe(3600);
  });

  it("returns null if those trades made money overall", () => {
    const t = [
      ...fillers(9),
      trip({
        net: 5000,
        entry: "2025-12-09 13:00",
        exit: "2025-12-09 15:30",
        openedOnExpiryDay: true,
        avgEntry: 1500,
      }),
    ];
    expect(detectExpiryOtm(t, ctx)).toBeNull();
  });
});

describe("holdingLosers", () => {
  const mk = (net: number, mins: number) =>
    trip({
      net,
      entry: "2025-12-04 10:00",
      exit: `2025-12-04 ${String(10 + Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`,
    });
  const winners = [10, 20, 30, 40, 50].map((m) => mk(1000, m)); // median 30
  it("flags losers held longer than winners and sums losses beyond the median winner", () => {
    const losers = [
      [-1000, 20],
      [-2000, 40],
      [-3000, 60],
      [-4000, 90],
      [-5000, 120],
    ].map(([n, m]) => mk(n!, m!)); // median 60 = 2x
    const leak = detectHoldingLosers([...winners, ...losers], ctx)!;
    expect(leak.impactPaise).toBe(14000);
    expect(leak.occurrences).toBe(4);
    expect(leak.metrics).toEqual({ medianWinnerMinutes: 30, medianLoserMinutes: 60 });
  });

  it("returns null below the ratio", () => {
    const losers = [20, 30, 40, 50, 60].map((m) => mk(-1000, m)); // median 40 = 1.33x
    expect(detectHoldingLosers([...winners, ...losers], ctx)).toBeNull();
  });
});

describe("overtrading", () => {
  // Trips/day: 1,1,2,2,6 -> p75 = 2. Day 5 (6 trips, -500 each) is overtrading.
  // Normal: 6 trips x +1000 -> avg 1000. Impact = (-500 - 1000) x 6 = 9000.
  const day = (d: string, n: number, net: number) =>
    Array.from({ length: n }, (_, i) =>
      trip({ net, entry: `${d} 1${i}:00`, exit: `${d} 1${i}:10` }),
    );
  const trips = [
    ...day("2025-12-01", 1, 1000),
    ...day("2025-12-02", 1, 1000),
    ...day("2025-12-03", 2, 1000),
    ...day("2025-12-04", 2, 1000),
    ...day("2025-12-05", 6, -500),
  ];

  it("computes the exact excess loss on busy days", () => {
    const leak = detectOvertrading(trips, ctx)!;
    expect(leak.impactPaise).toBe(9000);
    expect(leak.occurrences).toBe(1);
    expect(leak.evidence).toHaveLength(6);
    expect(leak.metrics).toMatchObject({
      tripsPerDayThreshold: 2,
      avgNetOverDaysPaise: -500,
      avgNetNormalDaysPaise: 1000,
    });
  });

  it("returns null when busy days do better", () => {
    const t = [
      ...day("2025-12-01", 1, -1000),
      ...day("2025-12-02", 1, -1000),
      ...day("2025-12-03", 2, -1000),
      ...day("2025-12-04", 2, -1000),
      ...day("2025-12-05", 6, 500),
    ];
    expect(detectOvertrading(t, ctx)).toBeNull();
  });

  it("needs enough days", () => {
    expect(detectOvertrading(day("2025-12-01", 12, -100), ctx)).toBeNull();
  });
});

describe("chargesDrag", () => {
  const make = (gross: number, charges: number) =>
    Array.from({ length: 10 }, (_, i) =>
      trip({
        net: gross - charges,
        gross,
        charges,
        entry: `2025-12-04 1${i}:00`,
        exit: `2025-12-04 1${i}:10`,
      }),
    );
  it("high above 30% of gross profit; impact = total charges", () => {
    const leak = detectChargesDrag(make(1000, 400), ctx)!;
    expect(leak.impactPaise).toBe(4000);
    expect(leak.severity).toBe("high");
    expect(leak.metrics).toMatchObject({ chargesToGrossProfit: 0.4 });
  });
  it("medium between 15% and 30%, low below", () => {
    expect(detectChargesDrag(make(1000, 200), ctx)!.severity).toBe("medium");
    expect(detectChargesDrag(make(1000, 100), ctx)!.severity).toBe("low");
  });
  it("high when gross is a loss", () => {
    const leak = detectChargesDrag(make(-1000, 100), ctx)!;
    expect(leak.severity).toBe("high");
    expect(leak.summary.en).toMatch(/gross loss/);
  });
  it("null when there are no charges", () => {
    expect(detectChargesDrag(make(1000, 0), ctx)).toBeNull();
  });
});

describe("stats helpers", () => {
  it("median and percentile", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(percentile([1, 1, 2, 2, 6], 75)).toBe(2);
    expect(percentile([1, 2, 3, 4], 50)).toBe(2.5);
  });
});
