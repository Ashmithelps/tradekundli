import { formatInr } from "../money";
import type { LeakDetector } from "./types";
import { confidenceFor, netLossOf, severityFor } from "./util";

/**
 * Expiry-day OTM buying: LONG option trips opened on the contract's expiry day with a cheap entry
 * premium. Without market data, "far OTM" is approximated as avg entry premium < maxPremiumPaise.
 * Impact = net loss of these trips (0 -> no leak).
 */
export const detectExpiryOtm: LeakDetector = (trips, { config }) => {
  if (trips.length < config.minTrips) return null;
  const max = config.expiryOtm.maxPremiumPaise;
  const hits = trips.filter(
    (t) =>
      t.direction === "LONG" &&
      (t.instrument.kind === "CE" || t.instrument.kind === "PE") &&
      t.openedOnExpiryDay &&
      t.avgEntryPaise < max,
  );
  const impact = netLossOf(hits);
  if (hits.length === 0 || impact <= 0) return null;

  return {
    id: "expiry_otm",
    title: { en: "Expiry-day cheap option buying", hi: "Expiry din sasta option khareedna" },
    summary: {
      en: `${hits.length} options bought on expiry day under ${formatInr(max)} premium lost ${formatInr(impact)}.`,
      hi: `Expiry din ${formatInr(max)} se sasta premium wale ${hits.length} options mein ${formatInr(impact)} gaye.`,
    },
    impactPaise: impact,
    occurrences: hits.length,
    evidence: hits.map((t) => t.id),
    severity: severityFor(impact, trips, config),
    confidence: confidenceFor(hits.length, config),
    metrics: { maxPremiumPaise: max },
  };
};
