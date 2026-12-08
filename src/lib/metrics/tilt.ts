// Tilt meter: how the trader behaves right after a losing trade compared with their other trades.
// Describes past behaviour only.
import type { NetRoundTrip } from "../charges";
import { istDate } from "../leaks/util";
import { minutesBetween } from "../time";

export type TiltLevel = "steady" | "some" | "high" | "not_enough_data";

/** Each group needs at least this many trips (and sized option trips) for a level. */
export const TILT_MIN_TRADES = 5;
export const TILT_HIGH_RATIO = 1.3;
export const TILT_SOME_RATIO = 1.1;
export const TILT_EXAMPLES = 3;

export type TiltGroup = {
  trades: number;
  /** Median option premium paid per trip (qty × entry price); null with no option trips */
  medianSizePaise: number | null;
  /** Option trips that went into the size median */
  sizedTrades: number;
  /** Median minutes from the previous same-day close to this entry; null if none */
  medianGapMin: number | null;
  /** 0..1 share of trips with positive net P&L; 0 for an empty group */
  winRate: number;
  netPaise: number;
};

export type Tilt = {
  afterLoss: TiltGroup;
  baseline: TiltGroup;
  /** afterLoss.medianSize ÷ baseline.medianSize; null if either is missing */
  sizeRatio: number | null;
  level: TiltLevel;
  /** Up to 3 after-loss option trips with the biggest size versus the normal median */
  examples: string[];
  /**
   * Futures trips left out of the size comparison: their size would be notional, which can't be
   * compared with option premium, and lot sizes are not known to the app.
   */
  futuresExcluded: number;
};

const isOption = (t: NetRoundTrip) => t.instrument.kind === "CE" || t.instrument.kind === "PE";

/**
 * Money paid (LONG) or received (SHORT) to open the position: Σ qty × price over the opening legs,
 * exact integer paise. Only meaningful for options (premium).
 */
export function tripSizePaise(t: NetRoundTrip): number {
  const openSide = t.direction === "LONG" ? "BUY" : "SELL";
  let sum = 0;
  for (const l of t.legs) if (l.side === openSide) sum += l.qty * l.pricePaise;
  return sum;
}

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

type Classified = { trip: NetRoundTrip; afterLoss: boolean; gapMin: number | null };

/**
 * For each trip: the most recent trip (by close time) that closed on the same IST day at or before
 * this trip's entry. If it lost money (net < 0), this trip is "after a loss". Ties on close time go
 * to the later entry, then the id, so the result never depends on input order.
 */
export function classifyTrips(trips: readonly NetRoundTrip[]): Classified[] {
  const byDay = new Map<string, NetRoundTrip[]>();
  for (const t of trips) {
    const d = istDate(t.exitAt);
    const list = byDay.get(d) ?? [];
    list.push(t);
    byDay.set(d, list);
  }
  for (const list of byDay.values())
    list.sort((a, b) =>
      a.exitAt !== b.exitAt
        ? a.exitAt < b.exitAt
          ? -1
          : 1
        : a.entryAt !== b.entryAt
          ? a.entryAt < b.entryAt
            ? -1
            : 1
          : a.id < b.id
            ? -1
            : 1,
    );

  return trips.map((t) => {
    const closed = byDay.get(istDate(t.entryAt)) ?? [];
    // Last trip (other than this one) whose close is at or before this entry.
    let prev: NetRoundTrip | null = null;
    let lo = 0;
    let hi = closed.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (closed[mid]!.exitAt <= t.entryAt) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo - 1; i >= 0; i--)
      if (closed[i]!.id !== t.id) {
        prev = closed[i]!;
        break;
      }
    if (!prev) return { trip: t, afterLoss: false, gapMin: null };
    return {
      trip: t,
      afterLoss: prev.netPnlPaise < 0,
      gapMin: minutesBetween(prev.exitAt, t.entryAt),
    };
  });
}

function group(items: Classified[]): TiltGroup {
  const sized = items.filter((c) => isOption(c.trip)).map((c) => tripSizePaise(c.trip));
  const gaps = items.flatMap((c) => (c.gapMin === null ? [] : [c.gapMin]));
  const wins = items.filter((c) => c.trip.netPnlPaise > 0).length;
  const m = median(sized);
  return {
    trades: items.length,
    medianSizePaise: m === null ? null : Math.round(m),
    sizedTrades: sized.length,
    medianGapMin: median(gaps),
    winRate: items.length ? wins / items.length : 0,
    netPaise: items.reduce((a, c) => a + c.trip.netPnlPaise, 0),
  };
}

export function tilt(trips: readonly NetRoundTrip[]): Tilt {
  const classified = classifyTrips(trips);
  const after = classified.filter((c) => c.afterLoss);
  const base = classified.filter((c) => !c.afterLoss);
  const afterLoss = group(after);
  const baseline = group(base);

  const sizeRatio =
    afterLoss.medianSizePaise !== null && baseline.medianSizePaise
      ? afterLoss.medianSizePaise / baseline.medianSizePaise
      : null;

  const enough =
    afterLoss.trades >= TILT_MIN_TRADES &&
    baseline.trades >= TILT_MIN_TRADES &&
    afterLoss.sizedTrades >= TILT_MIN_TRADES &&
    baseline.sizedTrades >= TILT_MIN_TRADES &&
    sizeRatio !== null;
  const level: TiltLevel = !enough
    ? "not_enough_data"
    : sizeRatio >= TILT_HIGH_RATIO
      ? "high"
      : sizeRatio >= TILT_SOME_RATIO
        ? "some"
        : "steady";

  const examples = after
    .filter((c) => isOption(c.trip))
    .map((c) => ({ id: c.trip.id, size: tripSizePaise(c.trip), at: c.trip.entryAt }))
    .sort((a, b) => b.size - a.size || (a.at < b.at ? -1 : 1))
    .slice(0, TILT_EXAMPLES)
    .map((e) => e.id);

  return {
    afterLoss,
    baseline,
    sizeRatio,
    level,
    examples,
    futuresExcluded: trips.filter((t) => t.instrument.kind === "FUT").length,
  };
}
