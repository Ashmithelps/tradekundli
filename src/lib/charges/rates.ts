/**
 * Dated F&O charge rates.
 *
 * Rates are stored as integer parts-per-billion (ppb) of turnover so that all charge math stays in
 * integers: charge_paise = round(turnover_paise * ppb / 1e9). 1% = 10,000,000 ppb.
 * Rates are written as the exact strings from the source page (via pct()/perCrore()) so they can be
 * checked against it by eye.
 *
 * NEVER fill a rate from memory. Every rate set must cite the page it was read from and when.
 */

export type ExchangeCode = "NSE" | "BSE";
export type ChargeSide = "BUY" | "SELL";

export type RateSet = {
  /**
   * First date (YYYY-MM-DD) this set applies to. When `effectiveFromConfirmed` is false, this is only
   * the date the rates were verified as current; the real start date is unknown.
   */
  effectiveFrom: string;
  effectiveFromConfirmed: boolean;
  source: string;
  /** Date the source was read */
  readOn: string;
  brokerage: {
    zerodha: {
      /** "0.03% or Rs. 20/executed order whichever is lower" */
      futures: { ppb: number; capPaise: number };
      /** "Flat Rs. 20 per executed order" */
      options: { flatPaise: number };
    };
  };
  /** STT/CTT. Options base = premium turnover; futures base = contract value. */
  stt: {
    futures: { ppb: number; side: ChargeSide };
    options: { ppb: number; side: ChargeSide };
  };
  /** Exchange transaction charges on turnover (options on premium). */
  exchangeTxn: Record<ExchangeCode, { futures: number; options: number }>;
  sebiPpb: number;
  stampDuty: {
    futures: { ppb: number; side: ChargeSide };
    options: { ppb: number; side: ChargeSide };
  };
  /** GST rate, applied to brokerage + exchange transaction charges + SEBI fee */
  gstPpb: number;
};

const PPB_PER_PERCENT = 10_000_000;

/** Exact percent string -> ppb, without floats. pct("0.03553") === 355300. */
export function pct(percent: string): number {
  const m = /^(\d+)(?:\.(\d{1,7}))?$/.exec(percent);
  if (!m) throw new Error(`pct(): unsupported rate "${percent}" (max 7 decimals)`);
  return Number(m[1]) * PPB_PER_PERCENT + Number((m[2] ?? "").padEnd(7, "0"));
}

/** Rupees per crore -> ppb. perCrore(10) === 1000 (₹10 / ₹1,00,00,000 = 1e-6). */
export function perCrore(rupees: number): number {
  if (!Number.isInteger(rupees)) throw new Error("perCrore(): whole rupees only");
  return rupees * 100;
}

export const RATE_SETS: readonly RateSet[] = [
  {
    // Read from https://zerodha.com/charges on 2026-12-04, F&O table ("F&O - Futures" / "F&O - Options").
    // The page shows no effective-from date for any F&O rate, so the start date is unconfirmed.
    effectiveFrom: "2026-12-04",
    effectiveFromConfirmed: false,
    source: "https://zerodha.com/charges",
    readOn: "2026-12-04",
    brokerage: {
      zerodha: {
        futures: { ppb: pct("0.03"), capPaise: 2000 }, // "0.03% or Rs. 20/executed order whichever is lower"
        options: { flatPaise: 2000 }, // "Flat Rs. 20 per executed order"
      },
    },
    stt: {
      futures: { ppb: pct("0.05"), side: "SELL" }, // "0.05% on the sell side"
      options: { ppb: pct("0.15"), side: "SELL" }, // "0.15% on sell side (on premium)"
    },
    exchangeTxn: {
      NSE: { futures: pct("0.00183"), options: pct("0.03553") }, // "NSE: 0.00183%" / "NSE: 0.03553% (on premium)"
      BSE: { futures: 0, options: pct("0.0325") }, // "BSE: 0" / "BSE: 0.0325% (on premium)"
    },
    sebiPpb: perCrore(10), // "₹10 / crore"
    stampDuty: {
      futures: { ppb: pct("0.002"), side: "BUY" }, // "0.002% or ₹200 / crore on buy side"
      options: { ppb: pct("0.003"), side: "BUY" }, // "0.003% or ₹300 / crore on buy side"
    },
    gstPpb: pct("18"), // "18% on (brokerage + SEBI charges + transaction charges)"
  },
];

export type RatesLookup = {
  rates: RateSet;
  /** False when no rate set is known to cover this date and the nearest one was used instead. */
  exact: boolean;
};

/** The rate set in effect on `tradeDate` (YYYY-MM-DD). Falls back to the earliest set, flagged inexact. */
export function getRates(tradeDate: string, sets: readonly RateSet[] = RATE_SETS): RatesLookup {
  const sorted = [...sets].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  if (sorted.length === 0) throw new Error("No charge rate sets configured");
  let found: RateSet | undefined;
  for (const s of sorted) if (s.effectiveFrom <= tradeDate) found = s;
  return found ? { rates: found, exact: true } : { rates: sorted[0]!, exact: false };
}
