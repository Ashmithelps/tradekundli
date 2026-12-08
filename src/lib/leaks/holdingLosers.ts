import { formatInr } from "../money";
import { formatDuration } from "../time";
import type { LeakDetector } from "./types";
import { confidenceFor, median, severityFor } from "./util";

/**
 * Holding losers: losers' median holding time is >= `ratio` x winners' median.
 * Impact = losses on losing trips held longer than the median winner.
 */
export const detectHoldingLosers: LeakDetector = (trips, { config }) => {
  if (trips.length < config.minTrips) return null;
  const { ratio, minEach } = config.holdingLosers;
  const winners = trips.filter((t) => t.netPnlPaise > 0);
  const losers = trips.filter((t) => t.netPnlPaise < 0);
  if (winners.length < minEach || losers.length < minEach) return null;

  const medWin = median(winners.map((t) => t.holdingMinutes));
  const medLoss = median(losers.map((t) => t.holdingMinutes));
  if (!(medLoss > medWin && medLoss >= ratio * medWin)) return null;

  const held = losers.filter((t) => t.holdingMinutes > medWin);
  const impact = held.reduce((a, t) => a - t.netPnlPaise, 0);
  if (held.length === 0 || impact <= 0) return null;

  const times = medWin === 0 ? "far" : `${(medLoss / medWin).toFixed(1)}x`;
  return {
    id: "holding_losers",
    title: { en: "Holding losers too long", hi: "Loss wale trade pakad ke baithna" },
    summary: {
      en: `Losing trades are held ${times} longer than winners (${formatDuration(medLoss)} vs ${formatDuration(medWin)}); ${held.length} of them lost ${formatInr(impact)}.`,
      hi: `Loss wale trades winners se ${times} zyada der pakde (${formatDuration(medLoss)} vs ${formatDuration(medWin)}); aise ${held.length} trades mein ${formatInr(impact)} gaye.`,
    },
    impactPaise: impact,
    occurrences: held.length,
    evidence: held.map((t) => t.id),
    severity: severityFor(impact, trips, config),
    confidence: confidenceFor(held.length, config),
    metrics: { medianWinnerMinutes: medWin, medianLoserMinutes: medLoss },
  };
};
