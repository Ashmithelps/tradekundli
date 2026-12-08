// "What if you had rules?": replays the trader's OWN closed round trips with some removed.
// It never invents trades and never uses market data. A skipped trip removes its gross P&L and its
// charges. Open positions are not round trips, so they are ignored (as everywhere else).
import type { NetRoundTrip } from "../charges";
import { istDate, istMinutes } from "../leaks/util";
import { minutesBetween } from "../time";

export type WhatIfRules = {
  /** Stop for the day once the net P&L of kept trips closed so far that day is <= −cap */
  dailyLossCapPaise?: number;
  /** Keep only the first N trips (by entry time) each day */
  maxTradesPerDay?: number;
  /** "HH:MM" IST; skip trips whose entry is at or after this time */
  noNewTradesAfter?: string;
  /** Skip LONG option trips whose average entry premium is below this */
  minOptionPremiumPaise?: number;
  /** Skip LONG option trips opened on their own expiry day */
  skipExpiryDayLongOptions?: boolean;
  /** Skip trips opened within N minutes after a kept losing trip closed (same day) */
  cooldownAfterLossMin?: number;
};

export type RuleId = keyof WhatIfRules;

/** Order in which rules are checked; the first rule that blocks a trip is its reason. */
export const RULE_ORDER: readonly RuleId[] = [
  "dailyLossCapPaise",
  "maxTradesPerDay",
  "noNewTradesAfter",
  "minOptionPremiumPaise",
  "skipExpiryDayLongOptions",
  "cooldownAfterLossMin",
];

export type WhatIfSummary = {
  netPaise: number;
  grossPaise: number;
  chargesPaise: number;
  trades: number;
  /** 0..1, share of trips with positive net P&L */
  winRate: number;
  /** Largest peak-to-trough fall of cumulative net P&L (exit order, peak starts at 0) */
  maxDrawdownPaise: number;
};

export type EquityPoint = { t: string; pnlPaise: number };

export type WhatIfResult = {
  actual: WhatIfSummary;
  simulated: WhatIfSummary;
  /** simulated.netPaise − actual.netPaise (negative = the rules would have cost money) */
  deltaPaise: number;
  kept: string[];
  skipped: { tripId: string; rule: RuleId }[];
  /** Cumulative net P&L after each trip, in exit order */
  equityActual: EquityPoint[];
  equitySimulated: EquityPoint[];
};

/** "14:00" -> 840; null if not a valid HH:MM. */
export function parseHhMm(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

const byExit = (a: NetRoundTrip, b: NetRoundTrip) =>
  a.exitAt < b.exitAt ? -1 : a.exitAt > b.exitAt ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const byEntry = (a: NetRoundTrip, b: NetRoundTrip) =>
  a.entryAt < b.entryAt ? -1 : a.entryAt > b.entryAt ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

const isLongOption = (t: NetRoundTrip) =>
  t.direction === "LONG" && (t.instrument.kind === "CE" || t.instrument.kind === "PE");

/** Summary and equity curve of a set of trips. */
export function summarise(trips: readonly NetRoundTrip[]): {
  summary: WhatIfSummary;
  equity: EquityPoint[];
} {
  const sorted = [...trips].sort(byExit);
  let net = 0;
  let gross = 0;
  let charges = 0;
  let wins = 0;
  let peak = 0;
  let maxDd = 0;
  const equity: EquityPoint[] = [];
  for (const t of sorted) {
    net += t.netPnlPaise;
    gross += t.grossPnlPaise;
    charges += t.chargesPaise;
    if (t.netPnlPaise > 0) wins++;
    peak = Math.max(peak, net);
    maxDd = Math.max(maxDd, peak - net);
    equity.push({ t: t.exitAt, pnlPaise: net });
  }
  return {
    summary: {
      netPaise: net,
      grossPaise: gross,
      chargesPaise: charges,
      trades: sorted.length,
      winRate: sorted.length ? wins / sorted.length : 0,
      maxDrawdownPaise: maxDd,
    },
    equity,
  };
}

/** Kept trips of the current day that had not closed yet when the last trip was checked. */
type DayState = {
  date: string;
  keptCount: number;
  /** Net P&L of kept trips that closed at or before the current entry */
  closedNet: number;
  /** Exit time of the latest kept losing trip that closed at or before the current entry */
  lastLossExit: string | null;
  /** Kept trips still open, sorted by exit time */
  pending: NetRoundTrip[];
};

function insertByExit(list: NetRoundTrip[], t: NetRoundTrip) {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (byExit(list[mid]!, t) <= 0) lo = mid + 1;
    else hi = mid;
  }
  list.splice(lo, 0, t);
}

/** Move kept trips that closed at or before `at` into the day's closed totals (no look-ahead). */
function settle(day: DayState, at: string) {
  let i = 0;
  while (i < day.pending.length && day.pending[i]!.exitAt <= at) {
    const t = day.pending[i]!;
    // Only trips that closed on this same IST day count towards today's state.
    if (istDate(t.exitAt) === day.date) {
      day.closedNet += t.netPnlPaise;
      if (t.netPnlPaise < 0 && (day.lastLossExit === null || t.exitAt > day.lastLossExit))
        day.lastLossExit = t.exitAt;
    }
    i++;
  }
  if (i > 0) day.pending.splice(0, i);
}

/** The first rule (in RULE_ORDER) that blocks this trip, or null if it is kept. */
function blockingRule(
  t: NetRoundTrip,
  rules: WhatIfRules,
  day: DayState,
  cutoffMin: number | null,
): RuleId | null {
  if (rules.dailyLossCapPaise !== undefined && day.closedNet <= -rules.dailyLossCapPaise)
    return "dailyLossCapPaise";
  if (rules.maxTradesPerDay !== undefined && day.keptCount >= rules.maxTradesPerDay)
    return "maxTradesPerDay";
  if (cutoffMin !== null && istMinutes(t.entryAt) >= cutoffMin) return "noNewTradesAfter";
  if (
    rules.minOptionPremiumPaise !== undefined &&
    isLongOption(t) &&
    t.avgEntryPaise < rules.minOptionPremiumPaise
  )
    return "minOptionPremiumPaise";
  if (rules.skipExpiryDayLongOptions && isLongOption(t) && t.openedOnExpiryDay)
    return "skipExpiryDayLongOptions";
  if (
    rules.cooldownAfterLossMin !== undefined &&
    day.lastLossExit !== null &&
    minutesBetween(day.lastLossExit, t.entryAt) <= rules.cooldownAfterLossMin
  )
    return "cooldownAfterLossMin";
  return null;
}

/**
 * Replays the trips day by day in entry order, keeping state from KEPT trips only.
 * Every trip ends up either in `kept` or in `skipped` with exactly one reason.
 */
export function simulate(trips: readonly NetRoundTrip[], rules: WhatIfRules): WhatIfResult {
  const cutoffMin = rules.noNewTradesAfter !== undefined ? parseHhMm(rules.noNewTradesAfter) : null;
  const kept: NetRoundTrip[] = [];
  const skipped: { tripId: string; rule: RuleId }[] = [];
  let day: DayState | null = null;

  for (const t of [...trips].sort(byEntry)) {
    const date = istDate(t.entryAt);
    if (!day || day.date !== date)
      day = { date, keptCount: 0, closedNet: 0, lastLossExit: null, pending: [] };
    settle(day, t.entryAt);

    const rule = blockingRule(t, rules, day, cutoffMin);
    if (rule) {
      skipped.push({ tripId: t.id, rule });
      continue;
    }
    kept.push(t);
    day.keptCount++;
    insertByExit(day.pending, t);
  }

  const a = summarise(trips);
  const s = summarise(kept);
  return {
    actual: a.summary,
    simulated: s.summary,
    deltaPaise: s.summary.netPaise - a.summary.netPaise,
    kept: kept.map((t) => t.id),
    skipped,
    equityActual: a.equity,
    equitySimulated: s.equity,
  };
}

/** True when no rule is switched on. */
export const noRules = (rules: WhatIfRules) =>
  RULE_ORDER.every((k) => rules[k] === undefined || rules[k] === false);

export type EquityRow = { t: string; actual: number; simulated: number };

/**
 * One row per actual trip (exit order) with both curves, for a single chart: the simulated curve
 * stays flat across skipped trips.
 */
export function mergeEquity(result: WhatIfResult): EquityRow[] {
  const sim = result.equitySimulated;
  let j = 0;
  let simNow = 0;
  return result.equityActual.map((p) => {
    while (j < sim.length && sim[j]!.t <= p.t) simNow = sim[j++]!.pnlPaise;
    return { t: p.t, actual: p.pnlPaise, simulated: simNow };
  });
}
