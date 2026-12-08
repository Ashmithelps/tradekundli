import { parseRupeesToPaise } from "../money";
import { parseDate, parseTime, toIstIso } from "../time";
import type { ParseError, ParseResult, RawTrade, Side } from "../types";

/**
 * Zerodha Console tradebook columns.
 * ASSUMED layout (see docs/csv-notes.md): not yet confirmed against a real export.
 * If a real file differs, fix it here; nothing else hard-codes Zerodha column names.
 */
export const ZERODHA_TRADEBOOK_COLUMNS = {
  symbol: "symbol",
  tradeDate: "trade_date",
  exchange: "exchange",
  segment: "segment",
  tradeType: "trade_type",
  quantity: "quantity",
  price: "price",
  tradeId: "trade_id",
  orderId: "order_id",
  executionTime: "order_execution_time",
  expiryDate: "expiry_date",
} as const;

const C = ZERODHA_TRADEBOOK_COLUMNS;

/** Columns that must be present for a file to count as a Zerodha tradebook. */
const REQUIRED = [
  C.symbol,
  C.tradeDate,
  C.exchange,
  C.segment,
  C.tradeType,
  C.quantity,
  C.price,
  C.tradeId,
  C.orderId,
] as const;

export const DEFAULT_EXECUTION_TIME = "09:15:00";

/** Normalise a header: strip BOM, trim, lowercase, spaces/hyphens -> underscores. */
export function normaliseHeader(h: string): string {
  return h
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export function detectZerodhaTradebook(headers: string[]): boolean {
  const set = new Set(headers.map(normaliseHeader));
  return REQUIRED.every((c) => set.has(c));
}

function parseSide(value: string): Side | null {
  const v = value.trim().toUpperCase();
  if (v === "BUY" || v === "B") return "BUY";
  if (v === "SELL" || v === "S") return "SELL";
  return null;
}

/** "75", "75.000000", "1,800" -> integer units. Rejects fractions, zero, negatives. */
function parseQuantity(value: string): number | null {
  const m = /^(\d+)(?:\.0*)?$/.exec(value.trim().replace(/,/g, ""));
  if (!m) return null;
  const q = Number(m[1]);
  return Number.isSafeInteger(q) && q > 0 ? q : null;
}

/**
 * Parse rows from a Zerodha tradebook (Papa Parse `header: true` output).
 * Never throws: bad rows are skipped and reported as errors, recoverable issues as warnings.
 * `sourceRow` assumes the header is file row 1 and there are no blank lines in between.
 */
export function parseZerodhaTradebook(rows: Record<string, string>[]): ParseResult {
  const trades: RawTrade[] = [];
  const errors: ParseError[] = [];
  const seenTradeIds = new Map<string, number>();

  rows.forEach((raw, i) => {
    const row = i + 2;
    const get = (key: string) => {
      for (const [k, v] of Object.entries(raw)) {
        if (normaliseHeader(k) === key) return (v ?? "").trim();
      }
      return "";
    };
    const fail = (message: string) => errors.push({ row, severity: "error", message });
    const warn = (message: string) => errors.push({ row, severity: "warning", message });

    const symbol = get(C.symbol).toUpperCase();
    const tradeId = get(C.tradeId);
    const orderId = get(C.orderId);
    const side = parseSide(get(C.tradeType));
    const quantity = parseQuantity(get(C.quantity));
    const pricePaise = parseRupeesToPaise(get(C.price));
    const tradeDate = parseDate(get(C.tradeDate));

    const problems: string[] = [];
    if (!symbol) problems.push("symbol is missing");
    if (!tradeId) problems.push("trade_id is missing");
    if (!orderId) problems.push("order_id is missing");
    if (!side) problems.push(`trade_type "${get(C.tradeType)}" is not buy/sell`);
    if (quantity === null)
      problems.push(`quantity "${get(C.quantity)}" is not a positive whole number`);
    if (pricePaise === null) problems.push(`price "${get(C.price)}" is not a valid amount`);
    if (!tradeDate) problems.push(`trade_date "${get(C.tradeDate)}" is not a valid date`);

    if (tradeId && seenTradeIds.has(tradeId)) {
      problems.push(
        `duplicate trade_id ${tradeId} (first seen on row ${seenTradeIds.get(tradeId)})`,
      );
    }

    // Execution time: missing -> 09:15 with a warning; present but unreadable -> error.
    let time = DEFAULT_EXECUTION_TIME;
    const rawTime = get(C.executionTime);
    if (!rawTime) {
      warn(`order_execution_time missing; assumed ${DEFAULT_EXECUTION_TIME.slice(0, 5)} IST`);
    } else {
      const parsed = parseTime(rawTime);
      if (!parsed) {
        problems.push(`order_execution_time "${rawTime}" is not a valid time`);
      } else {
        time = parsed.time;
        if (parsed.date && tradeDate && parsed.date !== tradeDate) {
          warn(
            `order_execution_time date ${parsed.date} differs from trade_date ${tradeDate}; used trade_date`,
          );
        }
      }
    }

    let expiryDate: string | undefined;
    const rawExpiry = get(C.expiryDate);
    if (rawExpiry) {
      expiryDate = parseDate(rawExpiry) ?? undefined;
      if (!expiryDate) warn(`expiry_date "${rawExpiry}" is not a valid date; ignored`);
    }

    if (problems.length) {
      fail(`Skipped: ${problems.join("; ")}`);
      return;
    }
    if (tradeId) seenTradeIds.set(tradeId, row);

    trades.push({
      broker: "zerodha",
      tradeId,
      orderId,
      symbol,
      exchange: get(C.exchange).toUpperCase(),
      segment: get(C.segment).toUpperCase(),
      side: side!,
      quantity: quantity!,
      pricePaise: pricePaise!,
      executedAt: toIstIso(tradeDate!, time),
      ...(expiryDate ? { expiryDate } : {}),
      sourceRow: row,
    });
  });

  return { trades, errors };
}
