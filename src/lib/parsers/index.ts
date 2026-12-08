import type { ParseResult } from "../types";
import { detectZerodhaTradebook, normaliseHeader, parseZerodhaTradebook } from "./zerodha";

export { detectZerodhaTradebook, parseZerodhaTradebook } from "./zerodha";
export { summariseTrades, type TradeSummary } from "./summary";

export type CsvFormat = "zerodha_tradebook" | "zerodha_pnl" | "unknown";

/**
 * Header hints of a Zerodha P&L / tax P&L report (ASSUMED, no real sample yet).
 * Also catches a report preamble row ("P&L Statement for ...") being read as the header.
 */
const PNL_HINT =
  /p&l|pnl|realised|realized|unrealised|unrealized|profit|buy_value|sell_value|turnover|statement/;

export function detectFormat(headers: string[]): CsvFormat {
  if (detectZerodhaTradebook(headers)) return "zerodha_tradebook";
  if (headers.map(normaliseHeader).some((h) => PNL_HINT.test(h))) return "zerodha_pnl";
  return "unknown";
}

export type TradebookParseOutcome =
  | ({ ok: true; format: "zerodha_tradebook" } & ParseResult)
  | { ok: false; format: CsvFormat; problem: FormatProblem };

/** Why a file can't be used (the UI maps these codes to text via i18n). */
export type FormatProblem = "pnl_report" | "unknown_format" | "no_rows";

/** Detect the format and parse. Returns a problem code for files we can't use. */
export function parseTradebook(
  headers: string[],
  rows: Record<string, string>[],
): TradebookParseOutcome {
  const format = detectFormat(headers);
  if (format === "zerodha_pnl") return { ok: false, format, problem: "pnl_report" };
  if (format === "unknown") return { ok: false, format, problem: "unknown_format" };
  if (rows.length === 0) return { ok: false, format, problem: "no_rows" };
  return { ok: true, format, ...parseZerodhaTradebook(rows) };
}
