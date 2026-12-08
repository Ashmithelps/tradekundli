// Break-even meter: the win rate a trader NEEDS (given their average win and loss) versus the win
// rate they HAVE. Describes past trades only.
import type { NetRoundTrip } from "../charges";

export type BreakevenBasis = "net" | "gross";

/** Below this many decided trips (wins + losses) the numbers are shown as low confidence. */
export const BREAKEVEN_MIN_TRIPS = 20;

export type Breakeven = {
  basis: BreakevenBasis;
  wins: number;
  losses: number;
  /** P&L exactly 0: counted, but left out of rates and averages */
  scratches: number;
  /** wins / (wins + losses), 0..1; 0 when there are no decided trips */
  winRate: number;
  avgWinPaise: number;
  /** Positive number */
  avgLossPaise: number;
  /** avgWin / avgLoss; null without wins or without losses */
  payoffRatio: number | null;
  /** avgLoss / (avgWin + avgLoss), 0..1; null without wins or without losses */
  breakevenWinRate: number | null;
  /** (winRate − breakevenWinRate) in percentage points; null when breakevenWinRate is null */
  gapPts: number | null;
  /** Average win that would break even at the CURRENT win rate; null without wins */
  avgWinNeededPaise: number | null;
  /** Per decided trip: winRate × avgWin − lossRate × avgLoss */
  expectancyPaise: number;
  confidence: "high" | "low";
  /** Which explanation the UI should show */
  status: "ok" | "noWins" | "noLosses" | "empty";
};

/**
 * Money sums stay in integer paise; averages are rounded to the nearest paisa only at the end.
 * Derived values use the exact sums: avgWinNeeded = avgLoss × lossRate / winRate = sumLoss / wins,
 * and expectancy = (sumWin − sumLoss) / (wins + losses).
 */
export function breakeven(
  trips: readonly NetRoundTrip[],
  basis: BreakevenBasis = "net",
): Breakeven {
  let wins = 0;
  let losses = 0;
  let scratches = 0;
  let sumWin = 0;
  let sumLoss = 0; // positive
  for (const t of trips) {
    const p = basis === "net" ? t.netPnlPaise : t.grossPnlPaise;
    if (p > 0) {
      wins++;
      sumWin += p;
    } else if (p < 0) {
      losses++;
      sumLoss -= p;
    } else scratches++;
  }
  const decided = wins + losses;
  const avgWin = wins ? sumWin / wins : 0;
  const avgLoss = losses ? sumLoss / losses : 0;
  const winRate = decided ? wins / decided : 0;
  const both = wins > 0 && losses > 0;
  const breakevenWinRate = both ? avgLoss / (avgWin + avgLoss) : null;

  return {
    basis,
    wins,
    losses,
    scratches,
    winRate,
    avgWinPaise: Math.round(avgWin),
    avgLossPaise: Math.round(avgLoss),
    payoffRatio: both ? avgWin / avgLoss : null,
    breakevenWinRate,
    gapPts: breakevenWinRate === null ? null : (winRate - breakevenWinRate) * 100,
    avgWinNeededPaise: wins ? Math.round(sumLoss / wins) : null,
    expectancyPaise: decided ? Math.round((sumWin - sumLoss) / decided) : 0,
    confidence: decided < BREAKEVEN_MIN_TRIPS ? "low" : "high",
    status: decided === 0 ? "empty" : wins === 0 ? "noWins" : losses === 0 ? "noLosses" : "ok",
  };
}

/** Whole-number percentages for display, never 0/100 unless exact (e.g. 0.996 -> 99). */
export function pctRounded(r: number): number {
  const p = Math.round(r * 100);
  if (p === 100 && r < 1) return 99;
  if (p === 0 && r > 0) return 1;
  return p;
}
