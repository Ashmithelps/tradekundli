// Which one-line summary the hero shows under the net P&L. Pure data; the UI turns it into words.
import type { Leak } from "../leaks";
import type { KundliReport } from "./generate";

export type Headline =
  /** Too few round trips to judge habits */
  | { kind: "few"; trips: number; minTrips: number }
  /** Net loss (or zero) with habits: names up to two of them, biggest first */
  | { kind: "lossHabits"; amountPaise: number; habits: number; names: Leak[] }
  /** Net loss with only non-habit leaks (e.g. charges drag) */
  | { kind: "lossLeaks"; names: Leak[] }
  | { kind: "lossClean" }
  /** Net profit, no habit found: share of gross profit that went to charges (whole %, ≥1 if any) */
  | { kind: "profitClean"; chargesPctOfGross: number }
  /** Net profit, but the biggest habit still cost money */
  | { kind: "profitLeak"; leak: Leak; impactPaise: number };

/**
 * "Habits" are leaks with evidence trips (charges drag has none: it applies to every trade and is
 * covered by the charges share in the profit sentence).
 */
export function headline(report: KundliReport): Headline {
  const { stats } = report;
  if (!report.hasEnoughTripsForLeaks)
    return { kind: "few", trips: stats.totalTrips, minTrips: report.minTripsForLeaks };

  const habits = report.leaks.filter((l) => l.evidence.length > 0);

  if (stats.netPnlPaise > 0) {
    const top = habits[0];
    if (top) return { kind: "profitLeak", leak: top, impactPaise: top.impactPaise };
    // Net > 0 means gross > 0, since charges are never negative.
    const raw = (stats.totalChargesPaise / stats.grossPnlPaise) * 100;
    const pct = Math.round(raw);
    return { kind: "profitClean", chargesPctOfGross: pct === 0 && raw > 0 ? 1 : pct };
  }

  if (report.uniqueLeakImpactPaise > 0 && habits.length > 0)
    return {
      kind: "lossHabits",
      amountPaise: report.uniqueLeakImpactPaise,
      habits: habits.length,
      names: habits.slice(0, 2),
    };
  if (report.leaks.length > 0) return { kind: "lossLeaks", names: report.leaks.slice(0, 2) };
  return { kind: "lossClean" };
}
