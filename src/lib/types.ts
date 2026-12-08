export type Side = "BUY" | "SELL";

export type Broker = "zerodha";

export type RawTrade = {
  broker: Broker;
  tradeId: string;
  orderId: string;
  /** As in the CSV, e.g. NIFTY24DEC24500CE */
  symbol: string;
  exchange: string;
  segment: string;
  side: Side;
  /** Units, not lots */
  quantity: number;
  /** Integer paise */
  pricePaise: number;
  /** ISO string in IST, e.g. 2026-11-28T10:42:13+05:30 */
  executedAt: string;
  /** YYYY-MM-DD if the CSV has it */
  expiryDate?: string;
  /** 1-based row in the file (header is row 1, first data row is row 2), for error messages */
  sourceRow: number;
};

export type ParseSeverity = "error" | "warning";

/** A problem with one row (or the whole file when row is 0). Errors skip the row; warnings do not. */
export type ParseError = {
  row: number;
  severity: ParseSeverity;
  message: string;
};

export type ParseResult = {
  trades: RawTrade[];
  errors: ParseError[];
};
