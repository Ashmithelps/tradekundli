import { describe, expect, it } from "vitest";
import { lastWeekdayOfMonth, parseFnoSymbol, type Instrument } from "./parseFnoSymbol";

// Patterns covered (from docs/csv-notes.md, still ASSUMED until a real file is inspected):
//   weekly  NIFTY 99A9999999 CE / PE   (YY + month code + DD + strike)
//   monthly NIFTY 99AAA99999 CE / PE   (YY + MMM + strike)
//   future  NIFTY 99AAA FUT
const OK_CASES: [string, Instrument, string?][] = [
  // monthly options (no CSV expiry -> last Tuesday, approx)
  [
    "NIFTY24DEC24500CE",
    {
      underlying: "NIFTY",
      kind: "CE",
      strike: 24500,
      expiry: "2024-12-31",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "RELIANCE24DEC1300PE",
    {
      underlying: "RELIANCE",
      kind: "PE",
      strike: 1300,
      expiry: "2024-12-31",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "BANKNIFTY25JAN51000PE",
    {
      underlying: "BANKNIFTY",
      kind: "PE",
      strike: 51000,
      expiry: "2025-01-28",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "NIFTY25DEC26000CE",
    {
      underlying: "NIFTY",
      kind: "CE",
      strike: 26000,
      expiry: "2025-12-30",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "HDFCBANK25FEB1287.5CE",
    {
      underlying: "HDFCBANK",
      kind: "CE",
      strike: 1287.5,
      expiry: "2025-02-25",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "M&M25MAR2900CE",
    {
      underlying: "M&M",
      kind: "CE",
      strike: 2900,
      expiry: "2025-03-25",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "BAJAJ-AUTO25APR8500PE",
    {
      underlying: "BAJAJ-AUTO",
      kind: "PE",
      strike: 8500,
      expiry: "2025-04-29",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "360ONE25JUN1100CE",
    {
      underlying: "360ONE",
      kind: "CE",
      strike: 1100,
      expiry: "2025-06-24",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "NIFTY24DEC24500CE",
    { underlying: "NIFTY", kind: "CE", strike: 24500, expiry: "2024-12-26", isWeekly: false },
    "2024-12-26",
  ],
  // weekly options
  [
    "NIFTY24D1224500CE",
    { underlying: "NIFTY", kind: "CE", strike: 24500, expiry: "2024-12-12", isWeekly: true },
  ],
  [
    "NIFTY25D0926000CE",
    { underlying: "NIFTY", kind: "CE", strike: 26000, expiry: "2025-12-09", isWeekly: true },
  ],
  [
    "NIFTY25D0925900PE",
    { underlying: "NIFTY", kind: "PE", strike: 25900, expiry: "2025-12-09", isWeekly: true },
  ],
  [
    "NIFTY2511324500PE",
    { underlying: "NIFTY", kind: "PE", strike: 24500, expiry: "2025-01-13", isWeekly: true },
  ],
  [
    "NIFTY25O1425200CE",
    { underlying: "NIFTY", kind: "CE", strike: 25200, expiry: "2025-10-14", isWeekly: true },
  ],
  [
    "NIFTY25N1125500PE",
    { underlying: "NIFTY", kind: "PE", strike: 25500, expiry: "2025-11-11", isWeekly: true },
  ],
  [
    "SENSEX24D1081000CE",
    { underlying: "SENSEX", kind: "CE", strike: 81000, expiry: "2024-12-10", isWeekly: true },
  ],
  [
    "FINNIFTY2492423500.5CE",
    { underlying: "FINNIFTY", kind: "CE", strike: 23500.5, expiry: "2024-09-24", isWeekly: true },
  ],
  // CSV expiry wins over the symbol-derived weekly date
  [
    "NIFTY24D1224500CE",
    { underlying: "NIFTY", kind: "CE", strike: 24500, expiry: "2024-12-11", isWeekly: true },
    "2024-12-11",
  ],
  // futures
  [
    "NIFTY24DECFUT",
    { underlying: "NIFTY", kind: "FUT", expiry: "2024-12-31", isWeekly: false, expiryApprox: true },
  ],
  [
    "BANKNIFTY24DECFUT",
    {
      underlying: "BANKNIFTY",
      kind: "FUT",
      expiry: "2024-12-31",
      isWeekly: false,
      expiryApprox: true,
    },
  ],
  [
    "BANKNIFTY25DECFUT",
    { underlying: "BANKNIFTY", kind: "FUT", expiry: "2025-12-30", isWeekly: false },
    "2025-12-30",
  ],
  [
    "M&M25JANFUT",
    { underlying: "M&M", kind: "FUT", expiry: "2025-01-28", isWeekly: false, expiryApprox: true },
  ],
  // equity
  ["RELIANCE", { underlying: "RELIANCE", kind: "EQ" }],
  ["M&M", { underlying: "M&M", kind: "EQ" }],
  ["BAJAJ-AUTO", { underlying: "BAJAJ-AUTO", kind: "EQ" }],
  ["360ONE", { underlying: "360ONE", kind: "EQ" }],
];

describe("parseFnoSymbol: recognised symbols", () => {
  it.each(OK_CASES)("%s (csv expiry %s)", (symbol, expected, expiryDate) => {
    expect(parseFnoSymbol(symbol, { expiryDate })).toEqual({ ok: true, instrument: expected });
  });

  it("is case- and whitespace-insensitive", () => {
    expect(parseFnoSymbol(" nifty24decfut ")).toMatchObject({
      ok: true,
      instrument: { kind: "FUT" },
    });
  });

  it("ignores a malformed CSV expiry", () => {
    expect(parseFnoSymbol("NIFTY24DECFUT", { expiryDate: "soon" })).toMatchObject({
      ok: true,
      instrument: { expiry: "2024-12-31", expiryApprox: true },
    });
  });
});

const BAD_CASES: [string, string][] = [
  ["NIFTY24DEC24500XE", "UNKNOWN_PATTERN"],
  ["NIFTY24D3224500CE", "INVALID_DATE"],
  ["NIFTY24D0024500CE", "INVALID_DATE"],
  ["NIFTY24XYZ24500CE", "UNKNOWN_PATTERN"],
  ["24DECFUT", "UNKNOWN_PATTERN"],
  ["NIFTYFUT", "UNKNOWN_PATTERN"],
  ["", "UNKNOWN_PATTERN"],
  ["NIFTY 24DEC FUT", "UNKNOWN_PATTERN"],
];

describe("parseFnoSymbol: typed errors", () => {
  it.each(BAD_CASES)("%s -> %s", (symbol, code) => {
    const r = parseFnoSymbol(symbol);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe(code);
      expect(r.error.symbol).toBe(symbol);
    }
  });
});

describe("lastWeekdayOfMonth", () => {
  it("finds the last Tuesday", () => {
    expect(lastWeekdayOfMonth(2024, 12, 2)).toBe("2024-12-31");
    expect(lastWeekdayOfMonth(2025, 2, 2)).toBe("2025-02-25");
    expect(lastWeekdayOfMonth(2025, 12, 2)).toBe("2025-12-30");
  });
  it("finds the last Thursday", () => {
    expect(lastWeekdayOfMonth(2024, 12, 4)).toBe("2024-12-26");
  });
});
