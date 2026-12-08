import type { NetRoundTrip } from "../charges";
import { formatInr } from "../money";
import type { LeakDetector } from "./types";
import { confidenceFor, istDate, percentile, severityFor, sumNet } from "./util";

/**
 * Overtrading: days with more trips (by entry date) than the trader's `percentile` of trips/day.
 * Impact = (avg net per trip on those days - avg on normal days) x trips on those days, if negative.
 * Computed exactly as sumOver - round(sumNormal x nOver / nNormal).
 */
export const detectOvertrading: LeakDetector = (trips, { config }) => {
  if (trips.length < config.minTrips) return null;
  const days = new Map<string, NetRoundTrip[]>();
  for (const t of trips) {
    const d = istDate(t.entryAt);
    days.set(d, [...(days.get(d) ?? []), t]);
  }
  if (days.size < config.overtrading.minDays) return null;

  const threshold = percentile(
    [...days.values()].map((ts) => ts.length),
    config.overtrading.percentile,
  );
  const overDays = [...days.entries()].filter(([, ts]) => ts.length > threshold);
  const normalDays = [...days.entries()].filter(([, ts]) => ts.length <= threshold);
  if (overDays.length === 0 || normalDays.length === 0) return null;

  const over = overDays.flatMap(([, ts]) => ts);
  const normal = normalDays.flatMap(([, ts]) => ts);
  const diffTotal = sumNet(over) - Math.round((sumNet(normal) * over.length) / normal.length);
  if (diffTotal >= 0) return null;
  const impact = -diffTotal;

  const avgOver = Math.round(sumNet(over) / over.length);
  const avgNormal = Math.round(sumNet(normal) / normal.length);
  return {
    id: "overtrading",
    title: { en: "Overtrading", hi: "Zarurat se zyada trading" },
    summary: {
      en: `On ${overDays.length} busy days (>${Math.floor(threshold)} trades) you averaged ${formatInr(avgOver)} per trade vs ${formatInr(avgNormal)} normally, costing ${formatInr(impact)}.`,
      hi: `${overDays.length} din jab ${Math.floor(threshold)} se zyada trades kiye, har trade ka average ${formatInr(avgOver)} raha vs normal ${formatInr(avgNormal)}; isse ${formatInr(impact)} ka nuksaan.`,
    },
    impactPaise: impact,
    occurrences: overDays.length,
    evidence: over.map((t) => t.id),
    severity: severityFor(impact, trips, config),
    confidence: confidenceFor(overDays.length, config),
    metrics: {
      tripsPerDayThreshold: threshold,
      avgNetOverDaysPaise: avgOver,
      avgNetNormalDaysPaise: avgNormal,
    },
  };
};
