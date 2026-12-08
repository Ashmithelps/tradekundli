import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { NetRoundTrip } from "../charges";
import { trip } from "../leaks/testkit";
import { parseCsvText } from "../parsers/csv";
import { processTable } from "../pipeline";
import type { KundliReport } from "../report";
import {
  medianTripsPerDay,
  mergeEquity,
  noRules,
  parseHhMm,
  RULE_ORDER,
  simulate,
  suggestRules,
  type WhatIfRules,
} from ".";

function report(file: string): KundliReport {
  const text = readFileSync(join(process.cwd(), "fixtures/synthetic", file), "utf8");
  const r = processTable(file, parseCsvText(text), "2026-12-08");
  if (!r.ok) throw new Error(r.problem);
  return r.report;
}

/** Every closed trip is either kept or skipped, exactly once, with exactly one reason. */
function expectPartition(trips: readonly NetRoundTrip[], rules: WhatIfRules) {
  const r = simulate(trips, rules);
  const ids = [...r.kept, ...r.skipped.map((s) => s.tripId)];
  expect(ids.length).toBe(trips.length);
  expect(new Set(ids)).toEqual(new Set(trips.map((t) => t.id)));
  for (const s of r.skipped) expect(RULE_ORDER).toContain(s.rule);
  expect(r.simulated.trades).toBe(r.kept.length);
}

describe("simulate on 02_expiry_gambler.csv (gross P&L, so charges don't matter)", () => {
  const trips = report("02_expiry_gambler.csv").roundTrips;
  const expiryRules: WhatIfRules = { skipExpiryDayLongOptions: true, minOptionPremiumPaise: 2000 };
  const gross = (rules: WhatIfRules) => simulate(trips, rules).simulated.grossPaise;

  it("no rules: simulated = actual = −₹59,887.75", () => {
    const r = simulate(trips, {});
    expect(r.actual.grossPaise).toBe(-5988775);
    expect(r.simulated.grossPaise).toBe(-5988775);
    expect(r.deltaPaise).toBe(0);
    expect(r.skipped).toEqual([]);
  });

  it("noNewTradesAfter 14:00", () => {
    // NOTE: the milestone spec expects +₹18,661.50. That is the answer for the 75 PLANTED trips
    // (each buy order as its own trip). The app's round trip runs from flat back to flat, so a
    // position opened before 14:00 and added to after 14:00 (e.g. NIFTY26O0623700PE on 6 Oct:
    // buys at 13:38, 13:54, 14:05, 14:16, held to expiry) is ONE trip entered at 13:38 and is
    // kept. With the app's 69 round trips the result is +₹5,739.50: the 17 afternoon trips
    // (−₹72,413.25) and 7 expiry-day trips entered after 14:00 (+₹6,786.00) are skipped.
    expect(gross({ noNewTradesAfter: "14:00" })).toBe(573950);
  });

  it("skipExpiryDayLongOptions + minOptionPremium ₹20: −₹24,566.75", () => {
    expect(gross(expiryRules)).toBe(-2456675);
  });

  it("both together: +₹47,846.50", () => {
    expect(gross({ ...expiryRules, noNewTradesAfter: "14:00" })).toBe(4784650);
  });

  it("every skipped trip has one reason; kept + skipped = all closed trips", () => {
    for (const rules of [
      {},
      { noNewTradesAfter: "14:00" },
      expiryRules,
      { ...expiryRules, noNewTradesAfter: "14:00" },
      {
        dailyLossCapPaise: 500000,
        maxTradesPerDay: 2,
        noNewTradesAfter: "13:00",
        minOptionPremiumPaise: 5000,
        skipExpiryDayLongOptions: true,
        cooldownAfterLossMin: 30,
      },
    ] satisfies WhatIfRules[])
      expectPartition(trips, rules);
  });

  it("the first rule in the listed order is the recorded reason", () => {
    // Cheap expiry-day option: blocked by both expiry rules; minOptionPremium comes first.
    const r = simulate(trips, expiryRules);
    expect(new Set(r.skipped.map((s) => s.rule))).toEqual(new Set(["minOptionPremiumPaise"]));
  });

  it("suggests only rules for leaks that fired", () => {
    const rep = report("02_expiry_gambler.csv");
    const fired = new Set(rep.leaks.map((l) => l.id));
    const rules = suggestRules(rep);
    expect(rules.skipExpiryDayLongOptions).toBe(true);
    expect(rules.minOptionPremiumPaise).toBe(2000);
    expect(rules.cooldownAfterLossMin !== undefined).toBe(fired.has("revenge"));
    expect(rules.maxTradesPerDay !== undefined).toBe(fired.has("overtrading"));
    if (rules.noNewTradesAfter) expect(fired.has("bad_hours")).toBe(true);
  });
});

describe("simulate rules (small cases)", () => {
  const d = "2025-12-04";

  it("daily loss cap never uses a trip that closes after the trip being checked (no look-ahead)", () => {
    const bigLoss = trip({ id: "A", net: -900000, entry: `${d} 09:30`, exit: `${d} 11:00` });
    const during = trip({ id: "B", net: 1000, entry: `${d} 10:00`, exit: `${d} 10:30` });
    const after = trip({ id: "C", net: 1000, entry: `${d} 11:30`, exit: `${d} 11:45` });
    const r = simulate([bigLoss, during, after], { dailyLossCapPaise: 500000 });
    // B was opened while A was still open, so A's loss was not known yet.
    expect(r.kept).toEqual(["A", "B"]);
    expect(r.skipped).toEqual([{ tripId: "C", rule: "dailyLossCapPaise" }]);
  });

  it("daily loss cap counts a trip that closed exactly at the entry time, and resets next day", () => {
    const loss = trip({ id: "A", net: -600000, entry: `${d} 09:30`, exit: `${d} 10:00` });
    const same = trip({ id: "B", net: 1000, entry: `${d} 10:00`, exit: `${d} 10:10` });
    const next = trip({ id: "C", net: 1000, entry: "2025-12-05 09:30", exit: "2025-12-05 09:40" });
    const r = simulate([loss, same, next], { dailyLossCapPaise: 500000 });
    expect(r.kept).toEqual(["A", "C"]);
  });

  it("state comes from KEPT trips only", () => {
    // B is skipped by the cut-off, so its loss must not trigger the loss cap for C.
    const a = trip({ id: "A", net: 1000, entry: `${d} 09:30`, exit: `${d} 09:40` });
    const b = trip({ id: "B", net: -900000, entry: `${d} 14:00`, exit: `${d} 14:10` });
    const c = trip({ id: "C", net: 1000, entry: `${d} 09:50`, exit: `${d} 09:55` });
    const r = simulate([a, b, c], { dailyLossCapPaise: 500000, noNewTradesAfter: "13:00" });
    expect(r.kept).toEqual(["A", "C"]);
    expect(r.skipped).toEqual([{ tripId: "B", rule: "noNewTradesAfter" }]);
  });

  it("max trades per day keeps the first N by entry time", () => {
    const ts = [3, 1, 2, 4].map((h) =>
      trip({ id: `T${h}`, net: 100, entry: `${d} 1${h}:00`, exit: `${d} 1${h}:30` }),
    );
    const r = simulate(ts, { maxTradesPerDay: 2 });
    expect(r.kept).toEqual(["T1", "T2"]);
    expect(r.skipped.map((s) => s.tripId)).toEqual(["T3", "T4"]);
  });

  it("no new trades at or after the cut-off", () => {
    const at = trip({ id: "AT", net: 100, entry: `${d} 14:00`, exit: `${d} 14:10` });
    const before = trip({ id: "BEFORE", net: 100, entry: `${d} 13:59`, exit: `${d} 14:30` });
    expect(simulate([at, before], { noNewTradesAfter: "14:00" }).kept).toEqual(["BEFORE"]);
  });

  it("premium floor and expiry rule only touch LONG options", () => {
    const cheapLong = trip({
      id: "L",
      net: -100,
      entry: `${d} 10:00`,
      exit: `${d} 10:10`,
      avgEntry: 1500,
    });
    const cheapShort = trip({
      id: "S",
      net: 100,
      entry: `${d} 10:20`,
      exit: `${d} 10:30`,
      avgEntry: 1500,
      direction: "SHORT",
      openedOnExpiryDay: true,
    });
    const fut = trip({
      id: "F",
      net: 100,
      entry: `${d} 10:40`,
      exit: `${d} 10:50`,
      avgEntry: 1500,
      kind: "FUT",
      openedOnExpiryDay: true,
    });
    const expiryLong = trip({
      id: "E",
      net: -100,
      entry: `${d} 11:00`,
      exit: `${d} 11:10`,
      avgEntry: 9000,
      openedOnExpiryDay: true,
    });
    const r = simulate([cheapLong, cheapShort, fut, expiryLong], {
      minOptionPremiumPaise: 2000,
      skipExpiryDayLongOptions: true,
    });
    expect(r.kept).toEqual(["S", "F"]);
    expect(r.skipped).toEqual([
      { tripId: "L", rule: "minOptionPremiumPaise" },
      { tripId: "E", rule: "skipExpiryDayLongOptions" },
    ]);
  });

  it("cooldown after a kept losing trip, same day only, inclusive window", () => {
    const loss = trip({ id: "A", net: -100, entry: `${d} 10:00`, exit: `${d} 10:30` });
    const inside = trip({ id: "B", net: 100, entry: `${d} 10:45`, exit: `${d} 10:50` });
    const outside = trip({ id: "C", net: 100, entry: `${d} 11:00`, exit: `${d} 11:05` });
    const lateLoss = trip({ id: "D", net: -100, entry: `${d} 15:00`, exit: `${d} 15:25` });
    const nextDay = trip({
      id: "E",
      net: 100,
      entry: "2025-12-05 09:20",
      exit: "2025-12-05 09:30",
    });
    const r = simulate([loss, inside, outside, lateLoss, nextDay], { cooldownAfterLossMin: 15 });
    expect(r.kept).toEqual(["A", "C", "D", "E"]);
    expect(r.skipped).toEqual([{ tripId: "B", rule: "cooldownAfterLossMin" }]);
  });

  it("a skipped trip removes its gross P&L and its charges", () => {
    const a = trip({ id: "A", net: 800, charges: 200, entry: `${d} 10:00`, exit: `${d} 10:10` });
    const b = trip({ id: "B", net: -700, charges: 100, entry: `${d} 14:00`, exit: `${d} 14:10` });
    const r = simulate([a, b], { noNewTradesAfter: "14:00" });
    expect(r.actual).toMatchObject({
      netPaise: 100,
      grossPaise: 400,
      chargesPaise: 300,
      trades: 2,
    });
    expect(r.simulated).toMatchObject({
      netPaise: 800,
      grossPaise: 1000,
      chargesPaise: 200,
      trades: 1,
    });
    expect(r.deltaPaise).toBe(700);
  });

  it("summary: win rate, drawdown and equity in exit order", () => {
    const ts = [
      trip({ id: "A", net: 1000, entry: `${d} 09:20`, exit: `${d} 09:30` }),
      trip({ id: "B", net: -3000, entry: `${d} 09:40`, exit: `${d} 09:50` }),
      trip({ id: "C", net: 500, entry: `${d} 10:00`, exit: `${d} 10:10` }),
    ];
    const r = simulate(ts, {});
    expect(r.actual.winRate).toBeCloseTo(2 / 3);
    expect(r.actual.maxDrawdownPaise).toBe(3000);
    expect(r.equityActual.map((p) => p.pnlPaise)).toEqual([1000, -2000, -1500]);
  });

  it("mergeEquity: the simulated curve stays flat across skipped trips", () => {
    const ts = [
      trip({ id: "A", net: 1000, entry: `${d} 09:20`, exit: `${d} 09:30` }),
      trip({ id: "B", net: -3000, entry: `${d} 14:10`, exit: `${d} 14:20` }),
      trip({ id: "C", net: 500, entry: `${d} 14:30`, exit: `${d} 14:40` }),
    ];
    const rows = mergeEquity(simulate(ts, { noNewTradesAfter: "14:05" }));
    expect(rows.map((r) => [r.actual, r.simulated])).toEqual([
      [1000, 1000],
      [-2000, 1000],
      [-1500, 1000],
    ]);
  });

  it("helpers", () => {
    expect(parseHhMm("14:00")).toBe(840);
    expect(parseHhMm("9:15")).toBe(555);
    expect(parseHhMm("25:00")).toBeNull();
    expect(parseHhMm("abc")).toBeNull();
    expect(noRules({})).toBe(true);
    expect(noRules({ skipExpiryDayLongOptions: false })).toBe(true);
    expect(noRules({ maxTradesPerDay: 3 })).toBe(false);
  });
});

describe("suggestRules", () => {
  it("demo month: every leak fired, so every preset appears; cut-off only from an afternoon slot", () => {
    const rep = report("demo_month.csv");
    const rules = suggestRules(rep);
    expect(rules.skipExpiryDayLongOptions).toBe(true);
    expect(rules.minOptionPremiumPaise).toBe(2000);
    expect(rules.cooldownAfterLossMin).toBe(15);
    expect(rules.maxTradesPerDay).toBe(medianTripsPerDay(rep));
    // Worst slots are 09:15–09:45 and 12:45–13:15; 09:15 would skip every trade.
    expect(rules.noNewTradesAfter).toBe("12:45");
    expect(rules.dailyLossCapPaise).toBeUndefined();
  });

  it("too few trips: no suggestions", () => {
    expect(suggestRules(report("nifty_intraday_simple.csv"))).toEqual({});
  });
});

describe("performance", () => {
  it("5,000 trips in under 50 ms", () => {
    const trips: NetRoundTrip[] = [];
    for (let i = 0; i < 5000; i++) {
      const day = 1 + Math.floor(i / 50);
      const date = `2025-${String(1 + Math.floor((day - 1) / 28)).padStart(2, "0")}-${String(((day - 1) % 28) + 1).padStart(2, "0")}`;
      const m = 9 * 60 + 15 + (i % 50) * 7;
      const hhmm = (x: number) =>
        `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
      trips.push(
        trip({
          id: `P${i}`,
          net: (i % 3 === 0 ? -1 : 1) * (1000 + (i % 17) * 100),
          entry: `${date} ${hhmm(m)}`,
          exit: `${date} ${hhmm(m + 5 + (i % 4) * 9)}`,
          avgEntry: 1000 + (i % 30) * 100,
          openedOnExpiryDay: i % 11 === 0,
        }),
      );
    }
    const rules: WhatIfRules = {
      dailyLossCapPaise: 1000000,
      maxTradesPerDay: 30,
      noNewTradesAfter: "14:30",
      minOptionPremiumPaise: 2000,
      skipExpiryDayLongOptions: true,
      cooldownAfterLossMin: 15,
    };
    simulate(trips, rules); // warm-up
    let best = Infinity;
    for (let k = 0; k < 5; k++) {
      const t0 = performance.now();
      simulate(trips, rules);
      best = Math.min(best, performance.now() - t0);
    }
    expect(best).toBeLessThan(50);
    expectPartition(trips, rules);
  });
});
