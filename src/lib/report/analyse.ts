import { allocateCharges, computeCharges, type ChargesResult, type NetRoundTrip } from "../charges";
import { matchFifo, type OpenPosition } from "../matching";
import type { RawTrade } from "../types";

export type AnalysisWarning = {
  symbol: string;
  message: string;
  /** Set for warnings the UI shows with its own (translated) text */
  code?: "held_to_expiry";
};

const HELD_TO_EXPIRY_MESSAGE =
  "Held to expiry: assumed to expire worthless; if it was ITM, actual P&L and charges differ (exercise STT + brokerage)";

export type TradeAnalysis = {
  asOf: string;
  roundTrips: NetRoundTrip[];
  openPositions: OpenPosition[];
  charges: ChargesResult;
  openPositionChargesPaise: number;
  totals: {
    grossPnlPaise: number;
    /** Charges allocated to closed round trips */
    roundTripChargesPaise: number;
    /** All charges paid, including on orders that are still open */
    allChargesPaise: number;
    netPnlPaise: number;
    winners: number;
    losers: number;
    closedByExpiry: number;
  };
  warnings: AnalysisWarning[];
};

/** RawTrade[] -> round trips with charges and net P&L. Pure; `asOf` is the IST date data is complete up to. */
export function analyseTrades(trades: readonly RawTrade[], asOf: string): TradeAnalysis {
  const matched = matchFifo(trades, { asOf });
  const charges = computeCharges(trades);
  const { roundTrips, openPositionChargesPaise } = allocateCharges(
    matched.roundTrips,
    matched.openPositions,
    charges.orders,
  );

  let gross = 0;
  let rtCharges = 0;
  let winners = 0;
  let losers = 0;
  let closedByExpiry = 0;
  for (const rt of roundTrips) {
    gross += rt.grossPnlPaise;
    rtCharges += rt.chargesPaise;
    if (rt.netPnlPaise > 0) winners++;
    else if (rt.netPnlPaise < 0) losers++;
    if (rt.closedByExpiry) closedByExpiry++;
  }

  return {
    asOf,
    roundTrips,
    openPositions: matched.openPositions,
    charges,
    openPositionChargesPaise,
    totals: {
      grossPnlPaise: gross,
      roundTripChargesPaise: rtCharges,
      allChargesPaise: charges.total.total,
      netPnlPaise: gross - rtCharges,
      winners,
      losers,
      closedByExpiry,
    },
    warnings: [
      ...matched.warnings,
      // Any position held to expiry: we assume a 0 exit and add no exercise STT/brokerage.
      ...roundTrips
        .filter((rt) => rt.closedByExpiry)
        .map((rt) => ({
          symbol: rt.symbol,
          message: HELD_TO_EXPIRY_MESSAGE,
          code: "held_to_expiry" as const,
        })),
      ...matched.openPositions
        .filter((p) => p.pastExpiry)
        .map((p) => ({
          symbol: p.symbol,
          message: HELD_TO_EXPIRY_MESSAGE,
          code: "held_to_expiry" as const,
        })),
      ...charges.warnings.map((w) => ({ symbol: w.symbol ?? w.orderId ?? "", message: w.message })),
    ],
  };
}
