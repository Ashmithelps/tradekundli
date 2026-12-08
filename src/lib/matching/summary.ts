import type { RoundTrip } from "./fifo";

export type RoundTripSummary = {
  count: number;
  winners: number;
  losers: number;
  totalGrossPnlPaise: number;
  closedByExpiry: number;
};

export function summariseRoundTrips(roundTrips: readonly RoundTrip[]): RoundTripSummary {
  let total = 0;
  let winners = 0;
  let losers = 0;
  let closedByExpiry = 0;
  for (const rt of roundTrips) {
    total += rt.grossPnlPaise;
    if (rt.grossPnlPaise > 0) winners++;
    else if (rt.grossPnlPaise < 0) losers++;
    if (rt.closedByExpiry) closedByExpiry++;
  }
  return { count: roundTrips.length, winners, losers, totalGrossPnlPaise: total, closedByExpiry };
}
