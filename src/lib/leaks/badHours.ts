import type { NetRoundTrip } from "../charges";
import { formatInr } from "../money";
import type { LeakDetector } from "./types";
import { confidenceFor, istMinutes, severityFor, sumNet } from "./util";

const OPEN = 9 * 60 + 15; // 09:15 IST
const CLOSE = 15 * 60 + 30; // 15:30 IST

const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Slot label for a slot index, e.g. 0 -> "09:15–09:45"; the last slot is clipped at 15:30. */
export function slotLabel(index: number, slotMinutes: number): string {
  const start = OPEN + index * slotMinutes;
  return `${hhmm(start)}–${hhmm(Math.min(start + slotMinutes, CLOSE))}`;
}

/** Slot index for an IST timestamp (0 = 09:15 slot), or null outside 09:15–15:30. */
export function slotIndexOf(iso: string, slotMinutes: number): number | null {
  const m = istMinutes(iso);
  if (m < OPEN || m >= CLOSE) return null;
  return Math.floor((m - OPEN) / slotMinutes);
}

/**
 * Bad hours: bucket trips by entry time into slots from 09:15. A slot is bad if it has enough trips,
 * a negative total net, and an average net per trip clearly below the overall average (see config).
 * Up to `maxSlots` worst slots are reported. Impact = net loss in those slots.
 * Trips entered outside 09:15–15:30 are ignored.
 */
export const detectBadHours: LeakDetector = (trips, { config }) => {
  if (trips.length < config.minTrips) return null;
  const { slotMinutes, minTripsPerSlot, minGapRatio, maxSlots } = config.badHours;

  const slots = new Map<number, NetRoundTrip[]>();
  for (const t of trips) {
    const m = istMinutes(t.entryAt);
    if (m < OPEN || m >= CLOSE) continue;
    const i = Math.floor((m - OPEN) / slotMinutes);
    slots.set(i, [...(slots.get(i) ?? []), t]);
  }

  const overallAvg = sumNet(trips) / trips.length;
  const meanAbs = trips.reduce((a, t) => a + Math.abs(t.netPnlPaise), 0) / trips.length;

  const bad = [...slots.entries()]
    .map(([i, ts]) => ({ i, ts, total: sumNet(ts), avg: sumNet(ts) / ts.length }))
    .filter(
      (s) =>
        s.ts.length >= minTripsPerSlot &&
        s.total < 0 &&
        overallAvg - s.avg >= minGapRatio * meanAbs,
    )
    .sort((a, b) => a.total - b.total || a.i - b.i)
    .slice(0, maxSlots);
  if (bad.length === 0) return null;

  const impact = -bad.reduce((a, s) => a + s.total, 0);
  const labels = bad.map((s) => slotLabel(s.i, slotMinutes));
  const evidence = bad.flatMap((s) => s.ts.map((t) => t.id));

  return {
    id: "bad_hours",
    title: { en: "Bad trading hours", hi: "Galat time pe trading" },
    summary: {
      en: `Trades entered at ${labels.join(", ")} lost ${formatInr(impact)} net.`,
      hi: `${labels.join(", ")} ke beech liye trades mein net ${formatInr(impact)} gaye.`,
    },
    impactPaise: impact,
    occurrences: evidence.length,
    evidence,
    severity: severityFor(impact, trips, config),
    confidence: confidenceFor(evidence.length, config),
    metrics: { slots: labels.join(", ") },
  };
};
