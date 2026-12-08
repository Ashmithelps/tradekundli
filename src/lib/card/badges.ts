import type { Leak } from "../leaks";
import type { KundliReport } from "../report";

export const LEAK_IDS = [
  "revenge",
  "bad_hours",
  "expiry_otm",
  "holding_losers",
  "overtrading",
  "charges_drag",
] as const;
export type LeakId = (typeof LEAK_IDS)[number];

/**
 * Order in which positive ("clean") badges are offered when a habit was NOT found.
 * Behaviour habits first, charges last.
 */
export const CLEAN_BADGE_ORDER: readonly LeakId[] = [
  "revenge",
  "overtrading",
  "holding_losers",
  "expiry_otm",
  "bad_hours",
  "charges_drag",
];

export const MAX_BADGES = 3;

export type Badge =
  | {
      kind: "leak";
      id: LeakId;
      severity: Leak["severity"];
      lowConfidence: boolean;
      impactPaise: number;
      /** bad_hours only: worst slot, e.g. "2:15–2:45 PM" */
      slot?: string;
    }
  | { kind: "clean"; id: LeakId };

const isLeakId = (id: string): id is LeakId => (LEAK_IDS as readonly string[]).includes(id);

/** "14:15–14:45" -> "2:15–2:45 PM"; "11:45–12:15" -> "11:45 AM–12:15 PM". */
export function formatSlot12h(slot: string): string {
  const m = /^(\d{2}):(\d{2})–(\d{2}):(\d{2})$/.exec(slot);
  if (!m) return slot;
  const part = (h: number, mm: string) => ({
    t: `${((h + 11) % 12) + 1}:${mm}`,
    ap: h < 12 ? "AM" : "PM",
  });
  const a = part(Number(m[1]), m[2]!);
  const b = part(Number(m[3]), m[4]!);
  return a.ap === b.ap ? `${a.t}–${b.t} ${b.ap}` : `${a.t} ${a.ap}–${b.t} ${b.ap}`;
}

/**
 * Up to 3 badges for the share card.
 * 1. Habits found (leaks), confident ones first, each group by impact (biggest first; the report's
 *    leak order breaks ties).
 * 2. If fewer than 3, fill with positive badges for habits that were checked and NOT found,
 *    in CLEAN_BADGE_ORDER.
 * With too few round trips the detectors don't run, so nothing can be claimed: no badges.
 */
export function selectBadges(report: KundliReport, max = MAX_BADGES): Badge[] {
  if (!report.hasEnoughTripsForLeaks) return [];

  const found = report.leaks.filter((l) => isLeakId(l.id));
  const ranked = found
    .map((l, i) => ({ l, i }))
    .sort(
      (a, b) =>
        Number(a.l.confidence === "low") - Number(b.l.confidence === "low") ||
        b.l.impactPaise - a.l.impactPaise ||
        a.i - b.i,
    )
    .map(({ l }): Badge => {
      const id = l.id as LeakId;
      const first = typeof l.metrics?.slots === "string" ? l.metrics.slots.split(", ")[0] : "";
      return {
        kind: "leak",
        id,
        severity: l.severity,
        lowConfidence: l.confidence === "low",
        impactPaise: l.impactPaise,
        ...(id === "bad_hours" && first ? { slot: formatSlot12h(first) } : {}),
      };
    });

  const foundIds = new Set(found.map((l) => l.id));
  const clean = CLEAN_BADGE_ORDER.filter((id) => !foundIds.has(id)).map((id): Badge => ({
    kind: "clean",
    id,
  }));

  return [...ranked, ...clean].slice(0, max);
}
