import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvText } from "./csv";
import { detectFormat, parseTradebook } from "./index";
import { detectZerodhaTradebook, parseZerodhaTradebook } from "./zerodha";
import { summariseTrades } from "./summary";

const FIXTURES = join(process.cwd(), "fixtures");
const load = (rel: string) => parseCsvText(readFileSync(join(FIXTURES, rel), "utf8"));

const TRADEBOOK_HEADERS = [
  "symbol",
  "isin",
  "trade_date",
  "exchange",
  "segment",
  "series",
  "trade_type",
  "auction",
  "quantity",
  "price",
  "trade_id",
  "order_id",
  "order_execution_time",
  "expiry_date",
];

/** Every tradebook fixture we can test against: synthetic + any local anonymised files. */
function tradebookFixtures(): string[] {
  const list = (dir: string) =>
    existsSync(join(FIXTURES, dir))
      ? readdirSync(join(FIXTURES, dir))
          .filter((f) => f.endsWith(".csv"))
          .map((f) => `${dir}/${f}`)
      : [];
  return [...list("synthetic"), ...list("anon")].filter((f) =>
    detectZerodhaTradebook(load(f).headers),
  );
}

describe("detection", () => {
  it("recognises tradebook headers, case/space-insensitively, with or without optional columns", () => {
    expect(detectZerodhaTradebook(TRADEBOOK_HEADERS)).toBe(true);
    expect(
      detectZerodhaTradebook(TRADEBOOK_HEADERS.map((h) => h.toUpperCase().replace("_", " "))),
    ).toBe(true);
    expect(
      detectZerodhaTradebook(
        TRADEBOOK_HEADERS.filter((h) => h !== "order_execution_time" && h !== "expiry_date"),
      ),
    ).toBe(true);
    expect(detectZerodhaTradebook(TRADEBOOK_HEADERS.filter((h) => h !== "trade_id"))).toBe(false);
  });

  it("detects P&L report headers as zerodha_pnl", () => {
    expect(detectFormat(load("synthetic/zerodha_pnl_report.csv").headers)).toBe("zerodha_pnl");
    expect(
      detectFormat(["Symbol", "Entry Date", "Exit Date", "Quantity", "Profit", "Taxable Profit"]),
    ).toBe("zerodha_pnl");
    expect(detectFormat(["P&L Statement for Equity from 2025-04-01 to 2025-12-04"])).toBe(
      "zerodha_pnl",
    );
  });

  it("returns the pnl_report problem for a P&L report", () => {
    const { headers, rows } = load("synthetic/zerodha_pnl_report.csv");
    expect(parseTradebook(headers, rows)).toEqual({
      ok: false,
      format: "zerodha_pnl",
      problem: "pnl_report",
    });
  });

  it("returns unknown for unrelated CSVs and tradebooks for tradebooks", () => {
    expect(detectFormat(["name", "email"])).toBe("unknown");
    expect(detectFormat(TRADEBOOK_HEADERS)).toBe("zerodha_tradebook");
  });
});

describe("row counts on every fixture", () => {
  const files = tradebookFixtures();
  it("finds at least the synthetic tradebooks", () => {
    expect(files.length).toBeGreaterThanOrEqual(3);
  });
  it.each(files)("%s: trades == data rows - rows with errors", (file) => {
    const { rows } = load(file);
    const { trades, errors } = parseZerodhaTradebook(rows);
    const errorRows = new Set(errors.filter((e) => e.severity === "error").map((e) => e.row));
    expect(trades.length).toBe(rows.length - errorRows.size);
    for (const t of trades) {
      expect(Number.isInteger(t.pricePaise)).toBe(true);
      expect(t.executedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+05:30$/);
    }
  });
});

describe("nifty_intraday_simple.csv", () => {
  const { trades, errors } = parseZerodhaTradebook(
    load("synthetic/nifty_intraday_simple.csv").rows,
  );

  it("parses all 6 rows cleanly", () => {
    expect(errors).toEqual([]);
    expect(trades).toHaveLength(6);
  });

  it("maps the first row exactly", () => {
    expect(trades[0]).toEqual({
      broker: "zerodha",
      tradeId: "SYN-T-0001",
      orderId: "SYN-O-0001",
      symbol: "NIFTY25D0926000CE",
      exchange: "NFO",
      segment: "FO",
      side: "BUY",
      quantity: 75,
      pricePaise: 12050,
      executedAt: "2025-12-04T09:20:15+05:30",
      expiryDate: "2025-12-09",
      sourceRow: 2,
    });
  });

  it("produces IST timestamps that are the correct instant", () => {
    // 09:20:15 IST == 03:50:15 UTC
    expect(new Date(trades[0]!.executedAt).toISOString()).toBe("2025-12-04T03:50:15.000Z");
    expect(trades.map((t) => t.executedAt.slice(11, 19))).toEqual([
      "09:20:15",
      "09:45:02",
      "10:30:10",
      "11:05:44",
      "13:15:00",
      "14:50:30",
    ]);
  });

  it("summarises", () => {
    expect(summariseTrades(trades)).toEqual({
      tradeCount: 6,
      firstDate: "2025-12-04",
      lastDate: "2025-12-04",
      symbolCount: 3,
    });
  });
});

describe("nifty_partial_fill_overnight.csv", () => {
  const { trades, errors } = parseZerodhaTradebook(
    load("synthetic/nifty_partial_fill_overnight.csv").rows,
  );

  it("keeps partial fills as separate trades sharing one order id", () => {
    expect(errors).toEqual([]);
    expect(trades).toHaveLength(4);
    expect(trades[0]!.orderId).toBe(trades[1]!.orderId);
    expect(trades[0]!.tradeId).not.toBe(trades[1]!.tradeId);
    expect(trades.map((t) => t.pricePaise)).toEqual([11000, 11005, 11800, 9550]);
  });

  it("spans two days", () => {
    expect(summariseTrades(trades)).toMatchObject({
      firstDate: "2025-12-04",
      lastDate: "2025-12-05",
    });
    expect(trades[3]!.executedAt).toBe("2025-12-05T09:16:40+05:30");
  });
});

describe("zerodha_bad_rows.csv", () => {
  const { rows } = load("synthetic/zerodha_bad_rows.csv");
  const { trades, errors } = parseZerodhaTradebook(rows);
  const errs = errors.filter((e) => e.severity === "error");
  const warns = errors.filter((e) => e.severity === "warning");

  it("skips bad rows without throwing", () => {
    expect(rows).toHaveLength(10);
    expect(trades).toHaveLength(4);
    expect(errs.map((e) => e.row)).toEqual([3, 4, 5, 6, 8, 9]);
    expect(warns.map((e) => e.row)).toEqual([2, 11]);
  });

  it("explains each error", () => {
    const byRow = Object.fromEntries(errs.map((e) => [e.row, e.message]));
    expect(byRow[3]).toMatch(/price "abc"/);
    expect(byRow[4]).toMatch(/trade_type "short"/);
    expect(byRow[5]).toMatch(/quantity "0"/);
    expect(byRow[6]).toMatch(/trade_id is missing/);
    expect(byRow[8]).toMatch(/duplicate trade_id SYN-T-0206 \(first seen on row 7\)/);
    expect(byRow[9]).toMatch(/trade_date "2025-02-30"/);
  });

  it("falls back to 09:15 IST when execution time is missing", () => {
    expect(trades[0]!.executedAt).toBe("2025-12-04T09:15:00+05:30");
    expect(warns[0]!.message).toMatch(/09:15/);
  });

  it("handles uppercase side, space-separated timestamps and bad expiry", () => {
    const fut = trades.filter((t) => t.symbol === "BANKNIFTY25DECFUT");
    expect(fut.map((t) => t.side)).toEqual(["BUY", "SELL"]);
    expect(fut[0]!.executedAt).toBe("2025-12-04T10:00:00+05:30");
    expect(fut[0]!.pricePaise).toBe(5921040);
    expect(fut[1]!.expiryDate).toBeUndefined();
  });
});

describe("parseTradebook", () => {
  it("rejects an empty tradebook", () => {
    const out = parseTradebook(TRADEBOOK_HEADERS, []);
    expect(out.ok).toBe(false);
  });
  it("strips a BOM from the first header", () => {
    const table = parseCsvText(
      "\uFEFF" + readFileSync(join(FIXTURES, "synthetic/nifty_intraday_simple.csv"), "utf8"),
    );
    expect(table.headers[0]).toBe("symbol");
    expect(parseTradebook(table.headers, table.rows).ok).toBe(true);
  });
});
