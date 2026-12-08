import { formatInr } from "../money";
import { minutesBetween } from "../time";
import type { LeakDetector } from "./types";
import { confidenceFor, istDate, netLossOf, pctText, severityFor, winRate } from "./util";

/**
 * Revenge trading: a trip opened within `windowMinutes` after a losing trip closed, same IST day.
 * Impact = net loss of those revenge trips (0 -> no leak).
 */
export const detectRevenge: LeakDetector = (trips, { config }) => {
  if (trips.length < config.minTrips) return null;
  const window = config.revenge.windowMinutes;
  const losses = trips.filter((t) => t.netPnlPaise < 0);

  const revenge = trips.filter((t) =>
    losses.some(
      (l) =>
        l.id !== t.id &&
        istDate(l.exitAt) === istDate(t.entryAt) &&
        l.exitAt <= t.entryAt &&
        minutesBetween(l.exitAt, t.entryAt) <= window,
    ),
  );
  const impact = netLossOf(revenge);
  if (revenge.length === 0 || impact <= 0) return null;

  const normal = trips.filter((t) => !revenge.includes(t));
  const revengeWin = winRate(revenge);
  const normalWin = winRate(normal);

  return {
    id: "revenge",
    title: { en: "Revenge trading", hi: "Revenge trading (badla trade)" },
    summary: {
      en: `${revenge.length} trades taken within ${window} min of a loss lost ${formatInr(impact)}; win rate ${pctText(revengeWin)} vs ${pctText(normalWin)} normally.`,
      hi: `Loss ke ${window} min ke andar liye ${revenge.length} trades mein ${formatInr(impact)} gaye; jeet ${pctText(revengeWin)} vs normal ${pctText(normalWin)}.`,
    },
    impactPaise: impact,
    occurrences: revenge.length,
    evidence: revenge.map((t) => t.id),
    severity: severityFor(impact, trips, config),
    confidence: confidenceFor(revenge.length, config),
    metrics: { revengeWinRate: revengeWin, normalWinRate: normalWin, windowMinutes: window },
  };
};
