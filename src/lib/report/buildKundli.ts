import type { NetRoundTrip } from "../charges";
import {
  ALL_DETECTORS,
  DEFAULT_LEAK_CONFIG,
  type Leak,
  type LeakConfig,
  type LeakDetector,
} from "../leaks";

export type DayPnl = { date: string; netPnlPaise: number; trips: number };

export type HeadlineStats = {
  netPnlPaise: number;
  grossPnlPaise: number;
  totalChargesPaise: number;
  totalTrips: number;
  /** 0..1, share of trips with positive net P&L */
  winRate: number;
  winCount: number;
  lossCount: number;
  /** Average net P&L of winning / losing trips (avgLoss is negative); 0 if none */
  avgWinPaise: number;
  avgLossPaise: number;
  /** Net P&L per trip */
  expectancyPaise: number;
  /** Largest peak-to-trough fall of cumulative net P&L, trips ordered by exit time, peak starts at 0 */
  maxDrawdownPaise: number;
  /** By IST exit date */
  bestDay: DayPnl | null;
  worstDay: DayPnl | null;
  ceNetPnlPaise: number;
  peNetPnlPaise: number;
  /** Trips opened on the contract's expiry day vs all others */
  expiryDayNetPnlPaise: number;
  otherDayNetPnlPaise: number;
  /** Sum of qty x price over every leg (premium for options, contract value for futures) */
  turnoverPaise: number;
};

export type KundliCore = {
  stats: HeadlineStats;
  /** Sorted by impact, biggest first. Impacts OVERLAP: never add them up. */
  leaks: Leak[];
  /**
   * Net loss of the union of all leaks' evidence trips (each trip counted once), as a positive number.
   * Charges drag has no evidence trips, so it is not part of this number.
   */
  uniqueLeakImpactPaise: number;
  uniqueLeakTripCount: number;
  /** 0-100, see kundliScore() */
  score: number;
  scorePenaltyPoints: number;
};

/** Points lost per 1% of turnover lost to leaks. */
export const SCORE_POINTS_PER_PERCENT_OF_TURNOVER = 10;

/**
 * Kundli score, 0-100. Starts at 100 and loses SCORE_POINTS_PER_PERCENT_OF_TURNOVER points for every
 * 1% of turnover lost to leaks (using the unique, de-duplicated leak impact so overlapping leaks are
 * not double counted), floored at 0.
 * Example: ₹10,00,000 premium turnover, ₹30,000 unique leak loss = 3% -> 100 - 30 = 70.
 * No turnover -> 100 (nothing to judge).
 */
export function kundliScore(
  uniqueLeakImpactPaise: number,
  turnoverPaise: number,
): { score: number; penalty: number } {
  if (turnoverPaise <= 0) return { score: 100, penalty: 0 };
  const penalty = Math.min(
    100,
    Math.round(
      (uniqueLeakImpactPaise * 100 * SCORE_POINTS_PER_PERCENT_OF_TURNOVER) / turnoverPaise,
    ),
  );
  return { score: 100 - penalty, penalty };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function computeStats(trips: readonly NetRoundTrip[]): HeadlineStats {
  const net = sum(trips.map((t) => t.netPnlPaise));
  const winners = trips.filter((t) => t.netPnlPaise > 0);
  const losers = trips.filter((t) => t.netPnlPaise < 0);

  let cum = 0;
  let peak = 0;
  let maxDd = 0;
  for (const t of [...trips].sort((a, b) =>
    a.exitAt < b.exitAt ? -1 : a.exitAt > b.exitAt ? 1 : 0,
  )) {
    cum += t.netPnlPaise;
    peak = Math.max(peak, cum);
    maxDd = Math.max(maxDd, peak - cum);
  }

  const days = new Map<string, DayPnl>();
  for (const t of trips) {
    const date = t.exitAt.slice(0, 10);
    const d = days.get(date) ?? { date, netPnlPaise: 0, trips: 0 };
    days.set(date, { date, netPnlPaise: d.netPnlPaise + t.netPnlPaise, trips: d.trips + 1 });
  }
  const dayList = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  const best = dayList.reduce<DayPnl | null>(
    (b, d) => (!b || d.netPnlPaise > b.netPnlPaise ? d : b),
    null,
  );
  const worst = dayList.reduce<DayPnl | null>(
    (w, d) => (!w || d.netPnlPaise < w.netPnlPaise ? d : w),
    null,
  );

  const netWhere = (f: (t: NetRoundTrip) => boolean) =>
    sum(trips.filter(f).map((t) => t.netPnlPaise));

  return {
    netPnlPaise: net,
    grossPnlPaise: sum(trips.map((t) => t.grossPnlPaise)),
    totalChargesPaise: sum(trips.map((t) => t.chargesPaise)),
    totalTrips: trips.length,
    winRate: trips.length ? winners.length / trips.length : 0,
    winCount: winners.length,
    lossCount: losers.length,
    avgWinPaise: winners.length
      ? Math.round(sum(winners.map((t) => t.netPnlPaise)) / winners.length)
      : 0,
    avgLossPaise: losers.length
      ? Math.round(sum(losers.map((t) => t.netPnlPaise)) / losers.length)
      : 0,
    expectancyPaise: trips.length ? Math.round(net / trips.length) : 0,
    maxDrawdownPaise: maxDd,
    bestDay: best,
    worstDay: worst,
    ceNetPnlPaise: netWhere((t) => t.instrument.kind === "CE"),
    peNetPnlPaise: netWhere((t) => t.instrument.kind === "PE"),
    expiryDayNetPnlPaise: netWhere((t) => t.openedOnExpiryDay),
    otherDayNetPnlPaise: netWhere((t) => !t.openedOnExpiryDay),
    turnoverPaise: sum(trips.flatMap((t) => t.legs.map((l) => l.qty * l.pricePaise))),
  };
}

export function buildKundli(
  trips: readonly NetRoundTrip[],
  opts: { config?: LeakConfig; detectors?: readonly LeakDetector[] } = {},
): KundliCore {
  const config = opts.config ?? DEFAULT_LEAK_CONFIG;
  const detectors = opts.detectors ?? ALL_DETECTORS;
  const leaks = detectors
    .map((d) => d(trips, { config }))
    .filter((l): l is Leak => l !== null)
    .sort((a, b) => b.impactPaise - a.impactPaise || a.id.localeCompare(b.id));

  const evidenceIds = new Set(leaks.flatMap((l) => l.evidence));
  const union = trips.filter((t) => evidenceIds.has(t.id));
  const uniqueLeakImpactPaise = Math.max(0, -sum(union.map((t) => t.netPnlPaise)));

  const stats = computeStats(trips);
  const { score, penalty } = kundliScore(uniqueLeakImpactPaise, stats.turnoverPaise);

  return {
    stats,
    leaks,
    uniqueLeakImpactPaise,
    uniqueLeakTripCount: union.length,
    score,
    scorePenaltyPoints: penalty,
  };
}
