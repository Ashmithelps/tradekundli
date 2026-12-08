import { formatInr } from "../money";
import type { Leak, LeakDetector } from "./types";
import { confidenceFor, pctText } from "./util";

/**
 * Charges drag: total charges as a share of gross profit (sum of gross P&L).
 * Impact = total charges. Severity: > highRatio -> high, > mediumRatio -> medium.
 * If gross P&L is zero or negative, charges only deepened a loss: severity high, ratio not defined.
 * Evidence is empty (every trip pays charges).
 */
export const detectChargesDrag: LeakDetector = (trips, { config }) => {
  if (trips.length < config.minTrips) return null;
  const charges = trips.reduce((a, t) => a + t.chargesPaise, 0);
  if (charges <= 0) return null;
  const gross = trips.reduce((a, t) => a + t.grossPnlPaise, 0);
  const ratio = gross > 0 ? charges / gross : null;

  const { highRatio, mediumRatio } = config.chargesDrag;
  const severity: Leak["severity"] =
    ratio === null || ratio > highRatio ? "high" : ratio > mediumRatio ? "medium" : "low";

  const summary =
    ratio === null
      ? {
          en: `You paid ${formatInr(charges)} in charges on top of a gross loss.`,
          hi: `Gross loss ke upar ${formatInr(charges)} charges bhi diye.`,
        }
      : {
          en: `Charges of ${formatInr(charges)} ate ${pctText(ratio)} of your gross profit.`,
          hi: `${formatInr(charges)} ke charges ne aapke gross profit ka ${pctText(ratio)} kha liya.`,
        };

  return {
    id: "charges_drag",
    title: { en: "Charges drag", hi: "Charges ka bojh" },
    summary,
    impactPaise: charges,
    occurrences: trips.length,
    evidence: [],
    severity,
    confidence: confidenceFor(trips.length, config),
    metrics: {
      grossPnlPaise: gross,
      ...(ratio === null ? {} : { chargesToGrossProfit: ratio }),
    } as Record<string, number>,
  };
};
