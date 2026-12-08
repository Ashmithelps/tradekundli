import type { KundliReport } from "../report";
import { istDate } from "../leaks/util";
import type { WhatIfRules } from "./simulate";

/** Premium floor suggested when the expiry-day cheap-option leak fired: ₹20. */
export const SUGGESTED_MIN_PREMIUM_PAISE = 2000;
/** Cooldown suggested when the revenge leak fired, in minutes. */
export const SUGGESTED_COOLDOWN_MIN = 15;
/**
 * A "no new trades after" cut-off only makes sense later in the day: a cut-off at the worst slot
 * when that slot is 09:15 would skip every trade. Slots starting before this are not used.
 */
export const EARLIEST_SUGGESTED_CUTOFF = "12:00";

/** Median number of round trips per IST entry day, rounded down, at least 1. */
export function medianTripsPerDay(report: KundliReport): number {
  const perDay = new Map<string, number>();
  for (const t of report.roundTrips) {
    const d = istDate(t.entryAt);
    perDay.set(d, (perDay.get(d) ?? 0) + 1);
  }
  const counts = [...perDay.values()].sort((a, b) => a - b);
  if (counts.length === 0) return 1;
  const mid = Math.floor(counts.length / 2);
  const m = counts.length % 2 ? counts[mid]! : (counts[mid - 1]! + counts[mid]!) / 2;
  return Math.max(1, Math.floor(m));
}

/** Start of the worst bad-hours slot that begins at or after EARLIEST_SUGGESTED_CUTOFF. */
function cutoffFromBadHours(slots: string): string | undefined {
  // metrics.slots is "14:15–14:45, 09:15–09:45", worst first.
  return slots
    .split(", ")
    .map((s) => s.slice(0, 5))
    .find((start) => /^\d{2}:\d{2}$/.test(start) && start >= EARLIEST_SUGGESTED_CUTOFF);
}

/** A preset built only from the leaks that actually fired in this report. */
export function suggestRules(report: KundliReport): WhatIfRules {
  const rules: WhatIfRules = {};
  if (!report.hasEnoughTripsForLeaks) return rules;
  for (const leak of report.leaks) {
    if (leak.id === "bad_hours" && typeof leak.metrics?.slots === "string") {
      const cutoff = cutoffFromBadHours(leak.metrics.slots);
      if (cutoff) rules.noNewTradesAfter = cutoff;
    } else if (leak.id === "expiry_otm") {
      rules.skipExpiryDayLongOptions = true;
      rules.minOptionPremiumPaise = SUGGESTED_MIN_PREMIUM_PAISE;
    } else if (leak.id === "revenge") {
      rules.cooldownAfterLossMin = SUGGESTED_COOLDOWN_MIN;
    } else if (leak.id === "overtrading") {
      rules.maxTradesPerDay = medianTripsPerDay(report);
    }
  }
  return rules;
}
