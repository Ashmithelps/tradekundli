import type { RawTrade } from "../types";

export type TradeSummary = {
  tradeCount: number;
  /** YYYY-MM-DD (IST) of the earliest and latest trade, or null when there are no trades */
  firstDate: string | null;
  lastDate: string | null;
  symbolCount: number;
};

export function summariseTrades(trades: readonly RawTrade[]): TradeSummary {
  if (trades.length === 0) {
    return { tradeCount: 0, firstDate: null, lastDate: null, symbolCount: 0 };
  }
  // executedAt is always "YYYY-MM-DDT...+05:30", so the first 10 chars are the IST date.
  const dates = trades.map((t) => t.executedAt.slice(0, 10)).sort();
  return {
    tradeCount: trades.length,
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
    symbolCount: new Set(trades.map((t) => t.symbol)).size,
  };
}
