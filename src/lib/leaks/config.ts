/** Every leak threshold lives here. Detectors must not hard-code numbers. */
export type LeakConfig = {
  /** Detectors return null below this many round trips in total. */
  minTrips: number;
  /** A leak's confidence is "low" when it has fewer occurrences than this. */
  minOccurrencesForHighConfidence: number;
  /**
   * Severity (except charges drag) = impact / sum(|net P&L| over all trips), a scale-free "how much
   * of your trading result does this habit explain".
   */
  severityHighRatio: number;
  severityMediumRatio: number;

  revenge: {
    /** A trip opened within this many minutes after a losing trip closed (same IST day). */
    windowMinutes: number;
  };
  badHours: {
    slotMinutes: number;
    /** Ignore slots with fewer trips than this. */
    minTripsPerSlot: number;
    /**
     * "Clearly worse than average": slot avg net per trip must be below the overall avg net per trip
     * by at least this fraction of the mean |net| per trip (a scale that is never ~0).
     */
    minGapRatio: number;
    /** Report at most this many worst slots. */
    maxSlots: number;
  };
  expiryOtm: {
    /** Proxy for "far OTM" (no market data): entry premium below this, in paise. */
    maxPremiumPaise: number;
  };
  holdingLosers: {
    /** Losers' median hold must be at least this multiple of winners' median hold. */
    ratio: number;
    /** Need at least this many winners and losers each. */
    minEach: number;
  };
  overtrading: {
    /** Days with more trips than this percentile of trips/day are "overtrading" days. */
    percentile: number;
    /** Need at least this many trading days. */
    minDays: number;
  };
  chargesDrag: {
    /** charges / gross profit above this -> high severity */
    highRatio: number;
    mediumRatio: number;
  };
};

export const DEFAULT_LEAK_CONFIG: LeakConfig = {
  minTrips: 10,
  minOccurrencesForHighConfidence: 5,
  severityHighRatio: 0.25,
  severityMediumRatio: 0.1,
  revenge: { windowMinutes: 15 },
  badHours: { slotMinutes: 30, minTripsPerSlot: 3, minGapRatio: 0.5, maxSlots: 2 },
  expiryOtm: { maxPremiumPaise: 2000 },
  holdingLosers: { ratio: 1.5, minEach: 3 },
  overtrading: { percentile: 75, minDays: 5 },
  chargesDrag: { highRatio: 0.3, mediumRatio: 0.15 },
};
