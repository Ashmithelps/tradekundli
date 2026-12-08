// Leak detectors, one file per detector.
import { detectBadHours } from "./badHours";
import { detectChargesDrag } from "./chargesDrag";
import { detectExpiryOtm } from "./expiryOtm";
import { detectHoldingLosers } from "./holdingLosers";
import { detectOvertrading } from "./overtrading";
import { detectRevenge } from "./revenge";
import type { LeakDetector } from "./types";

export const ALL_DETECTORS: readonly LeakDetector[] = [
  detectRevenge,
  detectBadHours,
  detectExpiryOtm,
  detectHoldingLosers,
  detectOvertrading,
  detectChargesDrag,
];

export { DEFAULT_LEAK_CONFIG, type LeakConfig } from "./config";
export type { Bilingual, Leak, LeakContext, LeakDetector } from "./types";
export {
  detectBadHours,
  detectChargesDrag,
  detectExpiryOtm,
  detectHoldingLosers,
  detectOvertrading,
  detectRevenge,
};
export { slotIndexOf, slotLabel } from "./badHours";
