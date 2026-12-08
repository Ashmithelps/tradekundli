import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { matchFifo } from "../matching";
import { parseCsvText } from "../parsers/csv";
import { parseZerodhaTradebook } from "../parsers/zerodha";
import type { RawTrade, Side } from "../types";
import { allocateCharges } from "./allocate";
import { brokerageFor, type Order } from "./brokerage";
import { buildOrders, computeCharges, computeOrderCharges } from "./compute";
import { allocateProportionally, applyRate } from "./math";
import { getRates, pct, perCrore, RATE_SETS, type RateSet } from "./rates";
import { chargesByMonth } from "./summary";

const RATES = RATE_SETS[0]!;

let n = 0;
function trade(
  side: Side,
  quantity: number,
  pricePaise: number,
  opts: { symbol?: string; orderId?: string; at?: string; exchange?: string } = {},
): RawTrade {
  n++;
  return {
    broker: "zerodha",
    tradeId: `T${n}`,
    orderId: opts.orderId ?? `O${n}`,
    symbol: opts.symbol ?? "NIFTY25D0926000CE",
    exchange: opts.exchange ?? "NFO",
    segment: "FO",
    side,
    quantity,
    pricePaise,
    executedAt: opts.at ?? `2025-12-04T10:${String(n % 60).padStart(2, "0")}:00+05:30`,
    sourceRow: n + 1,
  };
}

const order = (o: Partial<Order>): Order => ({
  broker: "zerodha",
  orderId: "X",
  symbol: "NIFTY25D0926000CE",
  exchange: "NSE",
  side: "BUY",
  kind: "OPT",
  date: "2026-12-04",
  quantity: 75,
  turnoverPaise: 903750,
  tradeIds: ["t"],
  ...o,
});

describe("rate helpers", () => {
  it("converts percent strings and per-crore rates exactly", () => {
    expect(pct("0.03553")).toBe(355300);
    expect(pct("0.00183")).toBe(18300);
    expect(pct("18")).toBe(180_000_000);
    expect(perCrore(10)).toBe(1000);
    expect(() => pct("0.000000001")).toThrow();
  });

  it("every rate set cites a source and read date", () => {
    for (const s of RATE_SETS) {
      expect(s.source).toMatch(/^https:\/\//);
      expect(s.readOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("matches the values read from zerodha.com/charges on 2026-12-04", () => {
    expect(RATES.stt.options).toEqual({ ppb: pct("0.15"), side: "SELL" });
    expect(RATES.stt.futures).toEqual({ ppb: pct("0.05"), side: "SELL" });
    expect(RATES.exchangeTxn.NSE).toEqual({ futures: pct("0.00183"), options: pct("0.03553") });
    expect(RATES.stampDuty.options).toEqual({ ppb: pct("0.003"), side: "BUY" });
    expect(RATES.stampDuty.futures).toEqual({ ppb: pct("0.002"), side: "BUY" });
  });

  it("getRates picks the set in effect, else flags the nearest as inexact", () => {
    const a = { ...RATES, effectiveFrom: "2025-01-01" } as RateSet;
    const b = { ...RATES, effectiveFrom: "2026-01-01", sebiPpb: 2000 } as RateSet;
    expect(getRates("2025-06-01", [b, a])).toEqual({ rates: a, exact: true });
    expect(getRates("2026-01-01", [a, b])).toEqual({ rates: b, exact: true });
    expect(getRates("2024-12-31", [a, b])).toEqual({ rates: a, exact: false });
  });
});

describe("integer math", () => {
  it("applyRate rounds half-up to the paisa and handles huge turnover", () => {
    expect(applyRate(1012500, pct("0.15"))).toBe(1519); // 1518.75
    expect(applyRate(500, pct("0.1"))).toBe(1); // 0.5 -> 1
    expect(applyRate(449, pct("0.1"))).toBe(0); // 0.449 -> 0
    // ₹500 crore of futures turnover: 5e11 paise * 0.05% = ₹25,00,000
    expect(applyRate(500_000_000_000, pct("0.05"))).toBe(250_000_000);
  });

  it("allocateProportionally always sums exactly", () => {
    expect(allocateProportionally(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocateProportionally(4672, [75, 75])).toEqual([2336, 2336]);
    expect(allocateProportionally(7, [0, 0])).toEqual([0, 0]);
    const parts = allocateProportionally(12345, [7, 13, 29, 51]);
    expect(parts.reduce((a, b) => a + b)).toBe(12345);
  });
});

describe("brokerage", () => {
  it("options: flat ₹20 per executed order", () => {
    expect(brokerageFor("zerodha", order({ turnoverPaise: 5 }), RATES)).toBe(2000);
    expect(brokerageFor("zerodha", order({ turnoverPaise: 99_00_00_000 }), RATES)).toBe(2000);
  });
  it("futures: 0.03% capped at ₹20", () => {
    // ₹50,000 * 0.03% = ₹15
    expect(brokerageFor("zerodha", order({ kind: "FUT", turnoverPaise: 5_000_000 }), RATES)).toBe(
      1500,
    );
    // ₹20,72,364 * 0.03% = ₹621.71 -> capped
    expect(brokerageFor("zerodha", order({ kind: "FUT", turnoverPaise: 207_236_400 }), RATES)).toBe(
      2000,
    );
  });

  it("one order with multiple fills = one brokerage", () => {
    const trades = [
      trade("BUY", 75, 11000, { orderId: "A" }),
      trade("BUY", 75, 11005, { orderId: "A" }),
      trade("BUY", 75, 11010, { orderId: "A" }),
    ];
    const { orders } = buildOrders(trades);
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ quantity: 225, turnoverPaise: 75 * (11000 + 11005 + 11010) });
    expect(computeCharges(trades).total.brokerage).toBe(2000);
  });
});

describe("side-specific charges", () => {
  it("stamp duty is buy side only", () => {
    const buy = computeOrderCharges(order({ side: "BUY" }), RATES);
    const sell = computeOrderCharges(order({ side: "SELL" }), RATES);
    expect(buy.stampDuty).toBe(27); // 9037.50 * 0.003% = 0.271125
    expect(sell.stampDuty).toBe(0);
  });

  it("options STT only on the side the config says (sell, on premium)", () => {
    expect(computeOrderCharges(order({ side: "BUY" }), RATES).stt).toBe(0);
    expect(computeOrderCharges(order({ side: "SELL", turnoverPaise: 1012500 }), RATES).stt).toBe(
      1519,
    );
    // If the config said BUY, it would flip.
    const flipped = {
      ...RATES,
      stt: { ...RATES.stt, options: { ppb: pct("0.15"), side: "BUY" } },
    } as RateSet;
    expect(computeOrderCharges(order({ side: "BUY", turnoverPaise: 1012500 }), flipped).stt).toBe(
      1519,
    );
    expect(computeOrderCharges(order({ side: "SELL", turnoverPaise: 1012500 }), flipped).stt).toBe(
      0,
    );
  });

  it("futures STT on contract value, sell side", () => {
    // ₹20,72,364 * 0.05% = ₹1,036.182 -> 103618 paise
    const c = computeOrderCharges(
      order({ kind: "FUT", side: "SELL", turnoverPaise: 207_236_400 }),
      RATES,
    );
    expect(c.stt).toBe(103618);
    expect(c.exchangeTxn).toBe(3792); // 0.00183% = 37.9242...
  });

  it("BSE options use BSE rates", () => {
    const c = computeOrderCharges(order({ exchange: "BSE", turnoverPaise: 1_000_000 }), RATES);
    expect(c.exchangeTxn).toBe(325); // ₹10,000 * 0.0325% = ₹3.25
  });

  it("GST is 18% of (brokerage + exchange txn + SEBI), not STT or stamp", () => {
    const c = computeOrderCharges(order({ side: "SELL", turnoverPaise: 1012500 }), RATES);
    expect(c.gst).toBe(applyRate(c.brokerage + c.exchangeTxn + c.sebi, pct("18")));
    // brokerage 2000 + txn 360 + sebi 1 = 2361 -> 18% = 424.98 -> 425
    expect([c.brokerage, c.exchangeTxn, c.sebi, c.gst]).toEqual([2000, 360, 1, 425]);
  });
});

describe("full synthetic day: fixtures/synthetic/nifty_intraday_simple.csv", () => {
  /*
   * Hand calculation (rates from zerodha.com/charges, read 2026-12-04). All NSE options, 6 orders.
   * Each component is rounded to the paisa per order. GST = 18% of (brokerage + txn + SEBI).
   *
   * Order  Side  Turnover    Brok   STT 0.15%(sell)  Txn 0.03553%     SEBI ₹10/cr      Stamp 0.003%(buy)  GST                       Total
   * O1     BUY   9,037.50    20.00  0                3.21102 -> 3.21  0.00904 -> 0.01  0.27113 -> 0.27   18% of 23.22 = 4.1796->4.18   27.67
   * O2     SELL  10,125.00   20.00  15.1875 -> 15.19 3.59741 -> 3.60  0.01013 -> 0.01  0                 18% of 23.61 = 4.2498->4.25   43.05
   * O3     BUY   14,700.00   20.00  0                5.22291 -> 5.22  0.01470 -> 0.01  0.44100 -> 0.44   18% of 25.23 = 4.5414->4.54   30.21
   * O4     SELL  12,037.50   20.00  18.05625->18.06  4.27692 -> 4.28  0.01204 -> 0.01  0                 18% of 24.29 = 4.3722->4.37   46.72
   * O5     BUY   4,807.50    20.00  0                1.70810 -> 1.71  0.00481 -> 0.00  0.14423 -> 0.14   18% of 21.71 = 3.9078->3.91   25.76
   * O6     SELL  5,253.75    20.00  7.880625 -> 7.88 1.86666 -> 1.87  0.00525 -> 0.01  0                 18% of 21.88 = 3.9384->3.94   33.70
   *
   * Totals: brokerage 120.00, STT 41.13, txn 19.89, SEBI 0.05, stamp 0.85, GST 25.19 => ₹207.11
   *
   * Round trips (gross from M2):
   *   NIFTY25D0926000CE  +1,087.50 - (27.67 + 43.05 = 70.72) = +1,016.78
   *   NIFTY25D0925900PE  -2,662.50 - (30.21 + 46.72 = 76.93) = -2,739.43
   *   NIFTY25D0926100CE    +446.25 - (25.76 + 33.70 = 59.46) =   +386.79
   *   Net = -1,128.75 - 207.11 = -1,335.86
   */
  const trades = parseZerodhaTradebook(
    parseCsvText(
      readFileSync(join(process.cwd(), "fixtures/synthetic/nifty_intraday_simple.csv"), "utf8"),
    ).rows,
  ).trades;
  const charges = computeCharges(trades);

  it("matches the hand-calculated component totals", () => {
    expect(charges.total).toEqual({
      brokerage: 12000,
      stt: 4113,
      exchangeTxn: 1989,
      sebi: 5,
      stampDuty: 85,
      gst: 2519,
      total: 20711,
    });
  });

  it("matches the hand-calculated per-order totals", () => {
    expect(charges.orders.map((o) => o.charges.total)).toEqual([
      2767, 4305, 3021, 4672, 2576, 3370,
    ]);
  });

  it("allocates to round trips and gives net P&L", () => {
    const m = matchFifo(trades);
    const { roundTrips, openPositionChargesPaise } = allocateCharges(
      m.roundTrips,
      m.openPositions,
      charges.orders,
    );
    expect(openPositionChargesPaise).toBe(0);
    expect(roundTrips.map((r) => [r.symbol, r.chargesPaise, r.netPnlPaise])).toEqual([
      ["NIFTY25D0926000CE", 7072, 101678],
      ["NIFTY25D0925900PE", 7693, -273943],
      ["NIFTY25D0926100CE", 5946, 38679],
    ]);
    expect(roundTrips.reduce((a, r) => a + r.netPnlPaise, 0)).toBe(-133586);
  });

  it("flags rates as approximate for dates before the verified date", () => {
    expect(charges.anyChargesApprox).toBe(true);
    expect(charges.orders[0]!.rateSource).toContain("zerodha.com/charges");
  });

  it("groups by month", () => {
    expect(chargesByMonth(charges.orders)).toEqual([
      { month: "2025-12", orders: 6, charges: charges.total },
    ]);
  });
});

describe("allocation", () => {
  it("splits one order across two round trips by quantity (direction flip)", () => {
    const trades = [
      trade("BUY", 50, 10000, { orderId: "A" }),
      trade("SELL", 100, 11000, { orderId: "B" }),
      trade("BUY", 50, 10500, { orderId: "C" }),
    ];
    const charges = computeCharges(trades);
    const m = matchFifo(trades);
    const { roundTrips } = allocateCharges(m.roundTrips, m.openPositions, charges.orders);
    const byOrder = Object.fromEntries(
      charges.orders.map((o) => [o.order.orderId, o.charges.total]),
    );
    const halfB = allocateProportionally(byOrder.B!, [50, 50]);
    expect(roundTrips[0]!.chargesPaise).toBe(byOrder.A! + halfB[0]!);
    expect(roundTrips[1]!.chargesPaise).toBe(halfB[1]! + byOrder.C!);
    expect(roundTrips[0]!.chargesPaise + roundTrips[1]!.chargesPaise).toBe(charges.total.total);
  });

  it("keeps charges of still-open quantity out of round trips, and totals reconcile", () => {
    const trades = [
      trade("BUY", 150, 10000, { orderId: "A" }),
      trade("SELL", 75, 11000, { orderId: "B" }),
    ];
    const charges = computeCharges(trades);
    const m = matchFifo(trades);
    const r = allocateCharges(m.roundTrips, m.openPositions, charges.orders);
    expect(r.openPositionChargesPaise).toBeGreaterThan(0);
    expect(r.roundTrips[0]!.chargesPaise + r.openPositionChargesPaise).toBe(charges.total.total);
  });

  it("expiry closes carry no exit charges", () => {
    const trades = [
      trade("BUY", 75, 1230, { symbol: "NIFTY25D0925800PE", at: "2025-12-09T13:05:00+05:30" }),
    ];
    const charges = computeCharges(trades);
    const m = matchFifo(trades, { asOf: "2025-12-10" });
    const r = allocateCharges(m.roundTrips, m.openPositions, charges.orders);
    expect(r.roundTrips[0]!.chargesPaise).toBe(charges.total.total);
    expect(charges.orders).toHaveLength(1);
  });

  it("skips non-F&O symbols with a warning", () => {
    const res = computeCharges([trade("BUY", 1, 100, { symbol: "RELIANCE" })]);
    expect(res.orders).toHaveLength(0);
    expect(res.warnings[0]!.message).toMatch(/charges not computed/);
  });
});
