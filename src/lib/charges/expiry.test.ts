import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { matchFifo } from "../matching";
import { parseCsvText } from "../parsers/csv";
import { parseZerodhaTradebook } from "../parsers/zerodha";
import { analyseTrades } from "../report/analyse";
import type { RawTrade, Side } from "../types";
import { allocateCharges } from "./allocate";
import { computeCharges } from "./compute";
import { RATE_SETS } from "./rates";

const opt = (
  side: Side,
  qty: number,
  pricePaise: number,
  at: string,
  symbol: string,
): RawTrade => ({
  broker: "zerodha",
  tradeId: `T-${symbol}-${at}`,
  orderId: `O-${symbol}-${at}`,
  symbol,
  exchange: "NFO",
  segment: "FO",
  side,
  quantity: qty,
  pricePaise,
  executedAt: `${at}+05:30`,
  expiryDate: "2025-12-09",
  sourceRow: 2,
});

function run(trades: RawTrade[], asOf = "2025-12-10") {
  const charges = computeCharges(trades);
  const m = matchFifo(trades, { asOf });
  return { charges, ...allocateCharges(m.roundTrips, m.openPositions, charges.orders) };
}

describe("long OTM/ATM option expiring worthless", () => {
  // BUY 75 @ ₹12.30 = ₹922.50 premium. Only the buy order is charged:
  // brokerage 20.00; STT 0 (buy side); txn 922.50 x 0.03553% = 0.3278 -> 0.33; SEBI 0.0009 -> 0.00;
  // stamp 922.50 x 0.003% = 0.0277 -> 0.03; GST 18% x (20.00 + 0.33 + 0.00) = 3.6594 -> 3.66. Total ₹24.02.
  const r = run([opt("BUY", 75, 1230, "2025-12-09T13:05:40", "NIFTY25D0925800PE")]);

  it("charges only the entry order: no brokerage or STT on the expiry leg", () => {
    expect(r.charges.orders).toHaveLength(1);
    expect(r.charges.total).toEqual({
      brokerage: 2000,
      stt: 0,
      exchangeTxn: 33,
      sebi: 0,
      stampDuty: 3,
      gst: 366,
      total: 2402,
    });
  });

  it("round trip closes at ₹0 and carries just those charges", () => {
    expect(r.roundTrips[0]).toMatchObject({
      closedByExpiry: true,
      avgExitPaise: 0,
      grossPnlPaise: -92250,
      chargesPaise: 2402,
      netPnlPaise: -94652,
    });
  });
});

describe("short option expiring worthless (writer)", () => {
  // SELL 75 @ ₹40.00 = ₹3,000 premium. Sell order: brokerage 20.00; STT 0.15% = 4.50;
  // txn 3000 x 0.03553% = 1.0659 -> 1.07; SEBI 0.003 -> 0.00; stamp 0 (sell side);
  // GST 18% x 21.07 = 3.7926 -> 3.79. Total ₹29.36. The expiry "buy back" adds nothing (no stamp, no brokerage).
  const r = run([opt("SELL", 75, 4000, "2025-12-08T10:02:11", "NIFTY25D0926500CE")]);

  it("has no buy-side stamp duty or second brokerage", () => {
    expect(r.charges.orders).toHaveLength(1);
    expect(r.charges.total).toEqual({
      brokerage: 2000,
      stt: 450,
      exchangeTxn: 107,
      sebi: 0,
      stampDuty: 0,
      gst: 379,
      total: 2936,
    });
    expect(r.roundTrips[0]).toMatchObject({ grossPnlPaise: 300000, netPnlPaise: 297064 });
  });
});

describe("position held to expiry that may have been ITM (exercised/assigned)", () => {
  // We can't see the settlement price, so: keep the 0 exit, add NO expiry brokerage or exercise STT,
  // and warn on every position held to expiry.
  const trades = parseZerodhaTradebook(
    parseCsvText(
      readFileSync(join(process.cwd(), "fixtures/synthetic/nifty_expired_worthless.csv"), "utf8"),
    ).rows,
  ).trades;
  const a = analyseTrades(trades, "2025-12-10");

  it("warns on every round trip held to expiry", () => {
    const held = a.warnings.filter((w) => w.code === "held_to_expiry");
    expect(held.map((w) => w.symbol).sort()).toEqual(["NIFTY25D0925800PE", "NIFTY25D0926500CE"]);
  });

  it("adds no expiry brokerage: one ₹20 per real order only", () => {
    expect(a.charges.orders).toHaveLength(2);
    expect(a.charges.total.brokerage).toBe(4000);
    expect(a.totals.allChargesPaise).toBe(2402 + 2936);
  });

  it("also warns on futures left open past expiry", () => {
    const fut: RawTrade = {
      ...opt("BUY", 35, 5921040, "2025-12-04T10:00:00", "BANKNIFTY25DECFUT"),
      expiryDate: "2025-12-30",
    };
    const b = analyseTrades([fut], "2026-01-05");
    expect(b.warnings.some((w) => w.code === "held_to_expiry")).toBe(true);
  });
});

describe("chargesApprox", () => {
  const trades = [
    opt("BUY", 75, 1000, "2025-12-04T10:00:00", "NIFTY25D0926000CE"),
    opt("SELL", 75, 1100, "2025-12-04T10:30:00", "NIFTY25D0926000CE"),
  ];

  it("is true for trades older than the oldest rate set (oldest set used)", () => {
    const set = { ...RATE_SETS[0]!, effectiveFrom: "2026-01-01", effectiveFromConfirmed: true };
    const charges = computeCharges(trades, (d) =>
      d >= set.effectiveFrom ? { rates: set, exact: true } : { rates: set, exact: false },
    );
    expect(charges.anyChargesApprox).toBe(true);
    const m = matchFifo(trades);
    expect(
      allocateCharges(m.roundTrips, m.openPositions, charges.orders).roundTrips[0]!.chargesApprox,
    ).toBe(true);
  });

  it("is false when a confirmed set covers the date", () => {
    const set = { ...RATE_SETS[0]!, effectiveFrom: "2025-01-01", effectiveFromConfirmed: true };
    const charges = computeCharges(trades, () => ({ rates: set, exact: true }));
    expect(charges.anyChargesApprox).toBe(false);
    const m = matchFifo(trades);
    expect(
      allocateCharges(m.roundTrips, m.openPositions, charges.orders).roundTrips[0]!.chargesApprox,
    ).toBe(false);
  });
});
