import { breakeven, pctRounded, tilt, type TiltLevel } from "../metrics";
import type { KundliReport } from "../report";
import { selectBadges, type Badge } from "./badges";

export type CardSize = "portrait" | "story";
export const CARD_SIZES: Record<CardSize, { width: number; height: number }> = {
  portrait: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

/** A badge as shown on the card: rupee impact removed when amounts are hidden. */
export type CardBadge = Badge extends infer B
  ? B extends { kind: "leak" }
    ? Omit<B, "impactPaise"> & { impactPaise: number | null }
    : B
  : never;

export type Punchline =
  | { kind: "few"; trips: number; minTrips: number }
  | { kind: "clean" }
  /** amountPaise is null when amounts are hidden; tripPct = share of trips touched by a habit */
  | { kind: "leak"; habits: number; amountPaise: number | null; tripPct: number };

/** Everything the share card shows. Pure data; with hideAmounts, no rupee value is present at all. */
export type CardData = {
  hideAmounts: boolean;
  /** "Nov 2025", "Nov–Dec 2025", "Dec 2025 – Jan 2026"; null with no round trips */
  period: string | null;
  /** null when there are too few trips to score */
  score: number | null;
  /** 0-100, rounded */
  winRatePct: number;
  trips: number;
  /** Round trips needed before habits (and badges) are judged */
  minTrips: number;
  netPnlPaise: number | null;
  badges: CardBadge[];
  punchline: Punchline;
  /** Break-even meter on net P&L ("Needs 54% · Has 41%"); null when it can't be shown confidently */
  breakeven: { needPct: number; havePct: number } | null;
  /** Tilt meter level ("Tilt: High"); null when there isn't enough data */
  tilt: Exclude<TiltLevel, "not_enough_data"> | null;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Month-level period label from two YYYY-MM-DD dates. */
export function formatPeriodMonths(from: string, to: string): string {
  const [fy, fm] = [from.slice(0, 4), MONTHS[Number(from.slice(5, 7)) - 1] ?? from.slice(5, 7)];
  const [ty, tm] = [to.slice(0, 4), MONTHS[Number(to.slice(5, 7)) - 1] ?? to.slice(5, 7)];
  if (fy === ty && fm === tm) return `${fm} ${fy}`;
  if (fy === ty) return `${fm}–${tm} ${fy}`;
  return `${fm} ${fy} – ${tm} ${ty}`;
}

/** Whole-number percentage, never showing 100 or 0 unless exact. */
export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  const p = Math.round((part / whole) * 100);
  if (p === 100 && part < whole) return 99;
  if (p === 0 && part > 0) return 1;
  return p;
}

export function buildCardData(report: KundliReport, opts: { hideAmounts: boolean }): CardData {
  const { hideAmounts } = opts;
  const { stats } = report;
  const badges: CardBadge[] = selectBadges(report).map((b) =>
    b.kind === "leak" && hideAmounts ? { ...b, impactPaise: null } : b,
  );

  const habits = report.leaks.filter((l) => l.evidence.length > 0).length;
  let punchline: Punchline;
  if (!report.hasEnoughTripsForLeaks)
    punchline = { kind: "few", trips: stats.totalTrips, minTrips: report.minTripsForLeaks };
  else if (habits > 0 && report.uniqueLeakImpactPaise > 0)
    punchline = {
      kind: "leak",
      habits,
      amountPaise: hideAmounts ? null : report.uniqueLeakImpactPaise,
      tripPct: percent(report.uniqueLeakTripCount, stats.totalTrips),
    };
  else punchline = { kind: "clean" };

  const be = breakeven(report.roundTrips, "net");
  const tiltLevel = tilt(report.roundTrips).level;

  return {
    hideAmounts,
    period: report.period ? formatPeriodMonths(report.period.from, report.period.to) : null,
    score: report.hasEnoughTripsForLeaks ? report.score : null,
    winRatePct: Math.round(stats.winRate * 100),
    trips: stats.totalTrips,
    minTrips: report.minTripsForLeaks,
    netPnlPaise: hideAmounts ? null : stats.netPnlPaise,
    badges,
    punchline,
    breakeven:
      be.breakevenWinRate !== null && be.confidence === "high"
        ? { needPct: pctRounded(be.breakevenWinRate), havePct: pctRounded(be.winRate) }
        : null,
    tilt: tiltLevel === "not_enough_data" ? null : tiltLevel,
  };
}
