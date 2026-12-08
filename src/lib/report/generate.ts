import type { ChargesBreakdown, NetRoundTrip } from "../charges";
import { DEFAULT_LEAK_CONFIG, slotIndexOf, slotLabel, type LeakConfig } from "../leaks";
import type { OpenPosition } from "../matching";
import type { RawTrade } from "../types";
import { analyseTrades, type AnalysisWarning } from "./analyse";
import { buildKundli, type KundliCore } from "./buildKundli";

export type CumulativePoint = { n: number; exitAt: string; cumNetPnlPaise: number };
export type SlotPoint = { label: string; netPnlPaise: number; trips: number };

/** Everything the report screen renders. Components only read this; they never compute. */
export type KundliReport = KundliCore & {
  asOf: string;
  /** IST dates of the first entry and last exit, or null with no round trips */
  period: { from: string; to: string } | null;
  /** Sorted by exit time */
  roundTrips: NetRoundTrip[];
  openPositions: OpenPosition[];
  /** All charges paid (every order, including still-open ones) */
  charges: ChargesBreakdown;
  openPositionChargesPaise: number;
  /** Leaks need at least this many round trips */
  minTripsForLeaks: number;
  hasEnoughTripsForLeaks: boolean;
  series: {
    /** Cumulative net P&L after each round trip, in exit order */
    cumulative: CumulativePoint[];
    /** Net P&L by entry time slot (09:15–15:30), only slots with trips, in time order */
    slots: SlotPoint[];
  };
  notes: {
    chargesApprox: boolean;
    closedByExpiry: number;
    /** Symbols held to expiry (options closed at ₹0, futures left open past expiry) */
    heldToExpiry: string[];
    /** Other warnings from matching/charges (already plain text) */
    other: AnalysisWarning[];
  };
};

export function cumulativeSeries(trips: readonly NetRoundTrip[]): CumulativePoint[] {
  let cum = 0;
  return [...trips]
    .sort((a, b) => (a.exitAt < b.exitAt ? -1 : a.exitAt > b.exitAt ? 1 : 0))
    .map((t, i) => ({ n: i + 1, exitAt: t.exitAt, cumNetPnlPaise: (cum += t.netPnlPaise) }));
}

export function slotSeries(trips: readonly NetRoundTrip[], slotMinutes: number): SlotPoint[] {
  const slots = new Map<number, SlotPoint>();
  for (const t of trips) {
    const i = slotIndexOf(t.entryAt, slotMinutes);
    if (i === null) continue;
    const s = slots.get(i) ?? { label: slotLabel(i, slotMinutes), netPnlPaise: 0, trips: 0 };
    slots.set(i, { ...s, netPnlPaise: s.netPnlPaise + t.netPnlPaise, trips: s.trips + 1 });
  }
  return [...slots.entries()].sort(([a], [b]) => a - b).map(([, s]) => s);
}

/** RawTrade[] -> the full report. Pure; `asOf` is the IST date the data is complete up to. */
export function generateReport(
  trades: readonly RawTrade[],
  asOf: string,
  config: LeakConfig = DEFAULT_LEAK_CONFIG,
): KundliReport {
  const a = analyseTrades(trades, asOf);
  const core = buildKundli(a.roundTrips, { config });
  const roundTrips = [...a.roundTrips].sort((x, y) =>
    x.exitAt < y.exitAt ? -1 : x.exitAt > y.exitAt ? 1 : 0,
  );
  const entries = roundTrips.map((t) => t.entryAt.slice(0, 10)).sort();
  const exits = roundTrips.map((t) => t.exitAt.slice(0, 10)).sort();

  const held = a.warnings.filter((w) => w.code === "held_to_expiry").map((w) => w.symbol);

  return {
    ...core,
    asOf,
    period: roundTrips.length ? { from: entries[0]!, to: exits[exits.length - 1]! } : null,
    roundTrips,
    openPositions: a.openPositions,
    charges: a.charges.total,
    openPositionChargesPaise: a.openPositionChargesPaise,
    minTripsForLeaks: config.minTrips,
    hasEnoughTripsForLeaks: roundTrips.length >= config.minTrips,
    series: {
      cumulative: cumulativeSeries(roundTrips),
      slots: slotSeries(roundTrips, config.badHours.slotMinutes),
    },
    notes: {
      chargesApprox: a.charges.anyChargesApprox,
      closedByExpiry: a.totals.closedByExpiry,
      heldToExpiry: [...new Set(held)],
      other: a.warnings.filter((w) => !w.code),
    },
  };
}
