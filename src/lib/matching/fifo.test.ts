import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvText } from "../parsers/csv";
import { detectZerodhaTradebook, parseZerodhaTradebook } from "../parsers/zerodha";
import type { RawTrade, Side } from "../types";
import { matchFifo, type RoundTrip } from "./fifo";
import { summariseRoundTrips } from "./summary";

let seq = 0;
/** Compact trade builder: t("BUY", 75, 12050, "2025-12-04 09:20") */
function t(
  side: Side,
  quantity: number,
  pricePaise: number,
  when: string,
  opts: { symbol?: string; tradeId?: string; orderId?: string; expiryDate?: string } = {},
): RawTrade {
  seq++;
  const [date, time] = when.split(" ");
  return {
    broker: "zerodha",
    tradeId: opts.tradeId ?? `T${String(seq).padStart(4, "0")}`,
    orderId: opts.orderId ?? `O${seq}`,
    symbol: opts.symbol ?? "NIFTY25D0926000CE",
    exchange: "NFO",
    segment: "FO",
    side,
    quantity,
    pricePaise,
    executedAt: `${date}T${time!.length === 5 ? `${time}:00` : time}+05:30`,
    ...(opts.expiryDate ? { expiryDate: opts.expiryDate } : {}),
    sourceRow: seq + 1,
  };
}

const sumValue = (trades: RawTrade[], side: Side) =>
  trades.filter((x) => x.side === side).reduce((a, x) => a + x.quantity * x.pricePaise, 0);

describe("matchFifo basics", () => {
  it("simple buy then sell -> LONG", () => {
    const { roundTrips, openPositions } = matchFifo([
      t("BUY", 75, 12050, "2025-12-04 09:20:15"),
      t("SELL", 75, 13500, "2025-12-04 09:45:02"),
    ]);
    expect(openPositions).toEqual([]);
    expect(roundTrips).toHaveLength(1);
    expect(roundTrips[0]).toMatchObject({
      direction: "LONG",
      quantity: 75,
      avgEntryPaise: 12050,
      avgExitPaise: 13500,
      grossPnlPaise: 108750,
      holdingMinutes: 24,
      isIntraday: true,
      openedOnExpiryDay: false,
      closedByExpiry: false,
      entryAt: "2025-12-04T09:20:15+05:30",
      exitAt: "2025-12-04T09:45:02+05:30",
    });
    expect(roundTrips[0]!.instrument).toMatchObject({
      underlying: "NIFTY",
      kind: "CE",
      strike: 26000,
    });
  });

  it("sell then buy -> SHORT (option writer)", () => {
    const { roundTrips } = matchFifo([
      t("SELL", 75, 8000, "2025-12-04 10:00"),
      t("BUY", 75, 6500, "2025-12-04 11:00"),
    ]);
    expect(roundTrips).toHaveLength(1);
    expect(roundTrips[0]).toMatchObject({ direction: "SHORT", grossPnlPaise: 112500 });
  });

  it("a losing short", () => {
    const { roundTrips } = matchFifo([
      t("SELL", 75, 8000, "2025-12-04 10:00"),
      t("BUY", 75, 9000, "2025-12-04 11:00"),
    ]);
    expect(roundTrips[0]!.grossPnlPaise).toBe(-75000);
  });

  it("partial fills on both sides form one round trip", () => {
    const { roundTrips } = matchFifo([
      t("BUY", 75, 11000, "2025-12-04 14:10:05", { orderId: "A" }),
      t("BUY", 75, 11005, "2025-12-04 14:10:06", { orderId: "A" }),
      t("SELL", 50, 11800, "2025-12-04 15:00:00", { orderId: "B" }),
      t("SELL", 100, 11810, "2025-12-04 15:00:01", { orderId: "B" }),
    ]);
    expect(roundTrips).toHaveLength(1);
    const rt = roundTrips[0]!;
    expect(rt.quantity).toBe(150);
    // (50*11800 + 100*11810) - (75*11000 + 75*11005) = 1771000 - 1650375
    expect(rt.grossPnlPaise).toBe(120625);
    expect(rt.legs.map((l) => [l.side, l.qty])).toEqual([
      ["BUY", 75],
      ["BUY", 75],
      ["SELL", 50],
      ["SELL", 100],
    ]);
    expect(rt.avgEntryPaise).toBe(11003); // 11002.5 rounded
  });

  it("one entry, three partial exits at different prices", () => {
    const { roundTrips } = matchFifo([
      t("BUY", 225, 10000, "2025-12-04 09:30"),
      t("SELL", 75, 11000, "2025-12-04 09:40"),
      t("SELL", 75, 9500, "2025-12-04 10:10"),
      t("SELL", 75, 12000, "2025-12-04 11:30"),
    ]);
    expect(roundTrips).toHaveLength(1);
    expect(roundTrips[0]).toMatchObject({
      quantity: 225,
      grossPnlPaise: 75 * 1000 - 75 * 500 + 75 * 2000,
      avgExitPaise: 10833, // 10833.33
      exitAt: "2025-12-04T11:30:00+05:30",
      holdingMinutes: 120,
    });
    expect(roundTrips[0]!.legs).toHaveLength(4);
  });

  it("splits FIFO lots in order when exits don't line up with entries", () => {
    const { roundTrips } = matchFifo([
      t("BUY", 50, 10000, "2025-12-04 09:30"),
      t("BUY", 100, 12000, "2025-12-04 09:31"),
      t("SELL", 75, 13000, "2025-12-04 09:40"),
      t("SELL", 75, 13000, "2025-12-04 09:50"),
    ]);
    expect(roundTrips[0]!.grossPnlPaise).toBe(150 * 13000 - (50 * 10000 + 100 * 12000));
  });

  it("direction flip closes the long and opens a short", () => {
    const { roundTrips, openPositions } = matchFifo([
      t("BUY", 50, 10000, "2025-12-04 09:30", { tradeId: "A" }),
      t("SELL", 100, 11000, "2025-12-04 10:00", { tradeId: "B" }),
      t("BUY", 50, 10500, "2025-12-04 10:30", { tradeId: "C" }),
    ]);
    expect(openPositions).toEqual([]);
    expect(roundTrips).toHaveLength(2);
    expect(roundTrips[0]).toMatchObject({ direction: "LONG", quantity: 50, grossPnlPaise: 50000 });
    expect(roundTrips[1]).toMatchObject({
      direction: "SHORT",
      quantity: 50,
      grossPnlPaise: 25000,
      entryAt: "2025-12-04T10:00:00+05:30",
    });
    // The flipping trade is split across both round trips.
    expect(roundTrips[0]!.legs.at(-1)).toMatchObject({ tradeId: "B", qty: 50 });
    expect(roundTrips[1]!.legs[0]).toMatchObject({ tradeId: "B", qty: 50 });
  });

  it("carried overnight is not intraday", () => {
    const { roundTrips } = matchFifo([
      t("BUY", 75, 11005, "2025-12-04 14:10:06"),
      t("SELL", 75, 9550, "2025-12-05 09:16:40"),
    ]);
    expect(roundTrips[0]).toMatchObject({
      isIntraday: false,
      holdingMinutes: 1146,
      grossPnlPaise: -109125,
    });
  });

  it("flags positions opened on expiry day", () => {
    const { roundTrips } = matchFifo([
      t("BUY", 75, 1230, "2025-12-09 13:05"),
      t("SELL", 75, 500, "2025-12-09 14:00"),
    ]);
    expect(roundTrips[0]!.openedOnExpiryDay).toBe(true);
  });

  it("sorts by time, then tradeId for ties", () => {
    const { roundTrips } = matchFifo([
      t("SELL", 75, 11000, "2025-12-04 09:30", { tradeId: "10" }),
      t("BUY", 75, 10000, "2025-12-04 09:30", { tradeId: "9" }),
    ]);
    // numeric-aware tie-break: 9 before 10 -> BUY first -> LONG
    expect(roundTrips[0]).toMatchObject({ direction: "LONG", grossPnlPaise: 75000 });
  });

  it("matches each symbol independently", () => {
    const { roundTrips } = matchFifo([
      t("BUY", 75, 10000, "2025-12-04 09:30", { symbol: "NIFTY25D0926000CE" }),
      t("BUY", 75, 20000, "2025-12-04 09:31", { symbol: "NIFTY25D0926000PE" }),
      t("SELL", 75, 21000, "2025-12-04 09:40", { symbol: "NIFTY25D0926000PE" }),
      t("SELL", 75, 9000, "2025-12-04 09:50", { symbol: "NIFTY25D0926000CE" }),
    ]);
    expect(roundTrips.map((r) => [r.symbol, r.grossPnlPaise])).toEqual([
      ["NIFTY25D0926000PE", 75000],
      ["NIFTY25D0926000CE", -75000],
    ]);
  });
});

describe("open positions and expiry", () => {
  it("leaves an unfinished position open, realising only the matched part", () => {
    const { roundTrips, openPositions } = matchFifo(
      [t("BUY", 150, 10000, "2025-12-04 09:30"), t("SELL", 75, 11000, "2025-12-04 10:00")],
      { asOf: "2025-12-05" },
    );
    expect(roundTrips).toHaveLength(1);
    expect(roundTrips[0]).toMatchObject({ quantity: 75, grossPnlPaise: 75000 });
    expect(openPositions).toEqual([
      expect.objectContaining({
        direction: "LONG",
        quantity: 75,
        avgEntryPaise: 10000,
        pastExpiry: false,
      }),
    ]);
  });

  it("closes an expired long option at 0 on expiry day 15:30", () => {
    const { roundTrips, openPositions } = matchFifo(
      [t("BUY", 75, 1230, "2025-12-09 13:05", { symbol: "NIFTY25D0925800PE" })],
      { asOf: "2025-12-10" },
    );
    expect(openPositions).toEqual([]);
    expect(roundTrips[0]).toMatchObject({
      direction: "LONG",
      closedByExpiry: true,
      exitAt: "2025-12-09T15:30:00+05:30",
      avgExitPaise: 0,
      grossPnlPaise: -92250,
      openedOnExpiryDay: true,
      isIntraday: true,
    });
    expect(roundTrips[0]!.legs.at(-1)).toMatchObject({
      tradeId: "EXPIRY",
      side: "SELL",
      pricePaise: 0,
    });
  });

  it("closes an expired short option at 0 (writer keeps the premium)", () => {
    const { roundTrips } = matchFifo(
      [t("SELL", 75, 4000, "2025-12-08 10:00", { symbol: "NIFTY25D0926500CE" })],
      { asOf: "2025-12-10" },
    );
    expect(roundTrips[0]).toMatchObject({
      direction: "SHORT",
      closedByExpiry: true,
      grossPnlPaise: 300000,
      isIntraday: false,
    });
  });

  it("does not close on expiry day itself, or without asOf", () => {
    const trades = [t("BUY", 75, 1230, "2025-12-09 13:05", { symbol: "NIFTY25D0925800PE" })];
    expect(matchFifo(trades, { asOf: "2025-12-09" }).openPositions).toHaveLength(1);
    expect(matchFifo(trades).openPositions).toHaveLength(1);
  });

  it("prefers the CSV expiry column", () => {
    const { roundTrips, openPositions } = matchFifo(
      [
        t("BUY", 75, 1230, "2025-12-08 13:05", {
          symbol: "NIFTY25D0925800PE",
          expiryDate: "2025-12-08",
        }),
      ],
      { asOf: "2025-12-09" },
    );
    expect(openPositions).toEqual([]);
    expect(roundTrips[0]!.exitAt).toBe("2025-12-08T15:30:00+05:30");
  });

  it("does not auto-close futures past expiry; flags them instead", () => {
    const { roundTrips, openPositions, warnings } = matchFifo(
      [
        t("BUY", 35, 5921040, "2025-12-04 10:00", {
          symbol: "BANKNIFTY25DECFUT",
          expiryDate: "2025-12-30",
        }),
      ],
      { asOf: "2026-01-05" },
    );
    expect(roundTrips).toEqual([]);
    expect(openPositions[0]).toMatchObject({ pastExpiry: true, quantity: 35 });
    expect(warnings[0]!.message).toMatch(/settlement price unknown/);
  });

  it("still matches unknown symbols, with a warning", () => {
    const { roundTrips, warnings } = matchFifo([
      t("BUY", 1, 100, "2025-12-04 10:00", { symbol: "WEIRD24XYZ1CE" }),
      t("SELL", 1, 150, "2025-12-04 10:05", { symbol: "WEIRD24XYZ1CE" }),
    ]);
    expect(roundTrips[0]!.grossPnlPaise).toBe(50);
    expect(warnings).toHaveLength(1);
  });
});

describe("P&L invariant: sum(gross) == sells - buys for fully closed symbols", () => {
  function check(trades: RawTrade[]) {
    const { roundTrips, openPositions } = matchFifo(trades);
    const openSymbols = new Set(openPositions.map((p) => p.symbol));
    const closed = trades.filter((x) => !openSymbols.has(x.symbol));
    const closedRts = roundTrips.filter((r: RoundTrip) => !openSymbols.has(r.symbol));
    const total = closedRts.reduce((a, r) => a + r.grossPnlPaise, 0);
    expect(total).toBe(sumValue(closed, "SELL") - sumValue(closed, "BUY"));
    for (const r of roundTrips) expect(Number.isInteger(r.grossPnlPaise)).toBe(true);
  }

  // Tradebook fixtures (synthetic + any local anonymised files).
  const dir = (d: string) =>
    existsSync(d)
      ? readdirSync(d)
          .filter((f) => f.endsWith(".csv"))
          .map((f) => join(d, f))
      : [];
  const files = [...dir("fixtures/synthetic"), ...dir("fixtures/anon")].filter((f) =>
    detectZerodhaTradebook(parseCsvText(readFileSync(f, "utf8")).headers),
  );
  it.each(files)("%s", (file) => {
    check(parseZerodhaTradebook(parseCsvText(readFileSync(file, "utf8")).rows).trades);
  });

  it("holds for 200 random sequences (with flips, partials, many symbols)", () => {
    let s = 42;
    const rand = () => (s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let run = 0; run < 200; run++) {
      const trades: RawTrade[] = [];
      const symbols = ["NIFTY25D0926000CE", "NIFTY25D0926000PE", "BANKNIFTY25DECFUT"];
      for (let i = 0; i < 30; i++) {
        const minute = String(i).padStart(2, "0");
        trades.push(
          t(
            rand() < 0.5 ? "BUY" : "SELL",
            25 * (1 + Math.floor(rand() * 6)),
            5 * Math.floor(rand() * 40000),
            `2025-12-04 10:${minute}`,
            {
              symbol: symbols[Math.floor(rand() * symbols.length)]!,
            },
          ),
        );
      }
      check(trades);
    }
  });
});

describe("summariseRoundTrips", () => {
  it("totals and counts", () => {
    const { roundTrips } = matchFifo(
      [
        t("BUY", 75, 12050, "2025-12-04 09:20"),
        t("SELL", 75, 13500, "2025-12-04 09:45"),
        t("BUY", 75, 1230, "2025-12-09 13:05", { symbol: "NIFTY25D0925800PE" }),
      ],
      { asOf: "2025-12-10" },
    );
    expect(summariseRoundTrips(roundTrips)).toEqual({
      count: 2,
      winners: 1,
      losers: 1,
      totalGrossPnlPaise: 108750 - 92250,
      closedByExpiry: 1,
    });
  });
});
