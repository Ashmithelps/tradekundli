/**
 * Parse Zerodha-style F&O trading symbols.
 *
 *   monthly option  NIFTY24DEC24500CE   underlying + YY + MMM + strike + CE|PE
 *   weekly option   NIFTY24D1224500CE   underlying + YY + M + DD + strike + CE|PE
 *                                       (M = 1-9 for Jan-Sep, O/N/D for Oct/Nov/Dec)
 *   future          NIFTY24DECFUT       underlying + YY + MMM + FUT
 *   equity          RELIANCE, M&M       anything without an F&O-looking tail
 *
 * Expiry: a CSV expiry_date always wins. Weekly symbols encode the exact date. Monthly symbols only
 * encode the month, so without a CSV expiry we fall back to the last Tuesday of the month and mark
 * it `expiryApprox: true`. Exchange expiry weekdays change over time; never treat it as exact.
 */

export type InstrumentKind = "FUT" | "CE" | "PE" | "EQ";

export type Instrument = {
  underlying: string;
  kind: InstrumentKind;
  /** Strike in rupees (may have decimals, e.g. 1287.5) */
  strike?: number;
  /** YYYY-MM-DD */
  expiry?: string;
  isWeekly?: boolean;
  /** True when expiry was guessed (last-Tuesday fallback), not read from CSV or symbol */
  expiryApprox?: boolean;
};

export type SymbolErrorCode = "UNKNOWN_PATTERN" | "INVALID_DATE";

export type SymbolError = {
  code: SymbolErrorCode;
  symbol: string;
  message: string;
};

export type SymbolParseResult =
  { ok: true; instrument: Instrument } | { ok: false; error: SymbolError };

/** Fallback weekday for monthly expiries when the CSV has no expiry (0 = Sun … 2 = Tue). */
export const MONTHLY_EXPIRY_FALLBACK_WEEKDAY = 2;

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MMM = MONTHS.join("|");
const WEEKLY_MONTH_CODES: Record<string, number> = {
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  O: 10,
  N: 11,
  D: 12,
};

// Underlying: letters, digits, & and -, lazily matched so the date/strike tail anchors the split.
const U = "([A-Z0-9&-]+?)";
const STRIKE = "(\\d+(?:\\.\\d+)?)";
const MONTHLY_OPTION = new RegExp(`^${U}(\\d{2})(${MMM})${STRIKE}(CE|PE)$`);
const WEEKLY_OPTION = new RegExp(`^${U}(\\d{2})([1-9OND])(\\d{2})${STRIKE}(CE|PE)$`);
const FUTURE = new RegExp(`^${U}(\\d{2})(${MMM})FUT$`);
const FNO_TAIL = /(\d(CE|PE)|FUT)$/;
// Equity: optional leading digits (360ONE), then letters/&/- only (M&M, BAJAJ-AUTO). No digits after letters.
const EQUITY = /^\d*[A-Z][A-Z&-]*$/;

const pad = (n: number) => String(n).padStart(2, "0");

function isRealDate(y: number, m: number, d: number): boolean {
  return m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Last given weekday (0=Sun..6=Sat) of a month, as YYYY-MM-DD. */
export function lastWeekdayOfMonth(year: number, month: number, weekday: number): string {
  const last = new Date(Date.UTC(year, month, 0));
  const back = (last.getUTCDay() - weekday + 7) % 7;
  return `${year}-${pad(month)}-${pad(last.getUTCDate() - back)}`;
}

function hasUnderlyingLetter(u: string): boolean {
  return /[A-Z]/.test(u);
}

export type ParseSymbolOptions = {
  /** YYYY-MM-DD from the CSV expiry column, if present. Preferred over the symbol. */
  expiryDate?: string;
};

export function parseFnoSymbol(
  rawSymbol: string,
  opts: ParseSymbolOptions = {},
): SymbolParseResult {
  const symbol = rawSymbol.trim().toUpperCase();
  const csvExpiry =
    opts.expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(opts.expiryDate) ? opts.expiryDate : undefined;
  const fail = (code: SymbolErrorCode, message: string): SymbolParseResult => ({
    ok: false,
    error: { code, symbol: rawSymbol, message },
  });

  // Monthly expiry: CSV date, else the approximate last-Tuesday fallback.
  const monthlyExpiry = (yy: string, mmm: string) =>
    csvExpiry
      ? { expiry: csvExpiry }
      : {
          expiry: lastWeekdayOfMonth(
            2000 + Number(yy),
            MONTHS.indexOf(mmm) + 1,
            MONTHLY_EXPIRY_FALLBACK_WEEKDAY,
          ),
          expiryApprox: true as const,
        };

  let m = WEEKLY_OPTION.exec(symbol);
  if (m && hasUnderlyingLetter(m[1]!)) {
    const [, underlying, yy, code, dd, strike, kind] = m as unknown as string[];
    const year = 2000 + Number(yy);
    const month = WEEKLY_MONTH_CODES[code!]!;
    const day = Number(dd);
    if (!isRealDate(year, month, day)) {
      return fail(
        "INVALID_DATE",
        `${rawSymbol}: weekly expiry ${yy}${code}${dd} is not a real date`,
      );
    }
    return {
      ok: true,
      instrument: {
        underlying: underlying!,
        kind: kind as "CE" | "PE",
        strike: Number(strike),
        expiry: csvExpiry ?? `${year}-${pad(month)}-${pad(day)}`,
        isWeekly: true,
      },
    };
  }

  m = MONTHLY_OPTION.exec(symbol);
  if (m && hasUnderlyingLetter(m[1]!)) {
    const [, underlying, yy, mmm, strike, kind] = m as unknown as string[];
    return {
      ok: true,
      instrument: {
        underlying: underlying!,
        kind: kind as "CE" | "PE",
        strike: Number(strike),
        isWeekly: false,
        ...monthlyExpiry(yy!, mmm!),
      },
    };
  }

  m = FUTURE.exec(symbol);
  if (m && hasUnderlyingLetter(m[1]!)) {
    const [, underlying, yy, mmm] = m as unknown as string[];
    return {
      ok: true,
      instrument: {
        underlying: underlying!,
        kind: "FUT",
        isWeekly: false,
        ...monthlyExpiry(yy!, mmm!),
      },
    };
  }

  if (EQUITY.test(symbol) && !FNO_TAIL.test(symbol)) {
    return { ok: true, instrument: { underlying: symbol, kind: "EQ" } };
  }

  return fail("UNKNOWN_PATTERN", `${rawSymbol}: not a recognised F&O or equity symbol`);
}
