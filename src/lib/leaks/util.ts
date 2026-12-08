import type { NetRoundTrip } from "../charges";
import type { LeakConfig } from "./config";
import type { Leak } from "./types";

export const sumNet = (trips: readonly NetRoundTrip[]) =>
  trips.reduce((a, t) => a + t.netPnlPaise, 0);

/** Net loss of a set of trips as a positive number (0 if they made money overall). */
export const netLossOf = (trips: readonly NetRoundTrip[]) => Math.max(0, -sumNet(trips));

export function median(xs: readonly number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** Percentile with linear interpolation between closest ranks (p in 0..100). */
export function percentile(xs: readonly number[], p: number): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const rank = (p / 100) * (s.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  return s[lo]! + (s[hi]! - s[lo]!) * (rank - lo);
}

/** Fraction of trips with positive net P&L (0..1). */
export const winRate = (trips: readonly NetRoundTrip[]) =>
  trips.length === 0 ? 0 : trips.filter((t) => t.netPnlPaise > 0).length / trips.length;

/** Severity from impact relative to the trader's overall activity (sum of |net| per trip). */
export function severityFor(
  impactPaise: number,
  trips: readonly NetRoundTrip[],
  config: LeakConfig,
): Leak["severity"] {
  const scale = trips.reduce((a, t) => a + Math.abs(t.netPnlPaise), 0);
  if (scale === 0) return "low";
  const r = impactPaise / scale;
  return r >= config.severityHighRatio
    ? "high"
    : r >= config.severityMediumRatio
      ? "medium"
      : "low";
}

export const confidenceFor = (occurrences: number, config: LeakConfig): Leak["confidence"] =>
  occurrences >= config.minOccurrencesForHighConfidence ? "high" : "low";

/** IST date of an IST ISO timestamp. */
export const istDate = (iso: string) => iso.slice(0, 10);

/** Minutes since midnight IST of an IST ISO timestamp. */
export const istMinutes = (iso: string) =>
  Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));

export const pctText = (r: number) => `${Math.round(r * 100)}%`;
