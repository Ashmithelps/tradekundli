import type { NetRoundTrip } from "../charges";
import type { LeakConfig } from "./config";

export type Bilingual = { en: string; hi: string };

export type Leak = {
  /** 'revenge', 'bad_hours', ... */
  id: string;
  /** hi = Hinglish in Roman script */
  title: Bilingual;
  /** One line with the number filled in */
  summary: Bilingual;
  /** Money lost to this habit, in paise (positive number = loss) */
  impactPaise: number;
  occurrences: number;
  /** RoundTrip ids, so the UI can show examples */
  evidence: string[];
  severity: "high" | "medium" | "low";
  /** low when the sample is small */
  confidence: "high" | "low";
  /** Detector-specific numbers (win rates, ratios, slot labels…) for the UI */
  metrics?: Record<string, number | string>;
};

export type LeakContext = { config: LeakConfig };

/** Round trips carry net P&L (after charges). */
export type LeakDetector = (trips: readonly NetRoundTrip[], ctx: LeakContext) => Leak | null;
