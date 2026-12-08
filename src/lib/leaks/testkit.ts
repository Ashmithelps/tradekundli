// Test helper: build NetRoundTrips with only the fields a test cares about. Not used by the app.
import type { NetRoundTrip } from "../charges";
import type { InstrumentKind } from "../symbols";
import { minutesBetween } from "../time";

let seq = 0;

export type TripSpec = {
  net: number;
  /** "2025-12-04 10:00" (IST) */
  entry: string;
  exit: string;
  gross?: number;
  charges?: number;
  kind?: InstrumentKind;
  direction?: "LONG" | "SHORT";
  avgEntry?: number;
  avgExit?: number;
  qty?: number;
  openedOnExpiryDay?: boolean;
  id?: string;
};

const iso = (s: string) => `${s.replace(" ", "T")}:00+05:30`;

export function trip(spec: TripSpec): NetRoundTrip {
  seq++;
  const charges = spec.charges ?? 0;
  const gross = spec.gross ?? spec.net + charges;
  const qty = spec.qty ?? 75;
  const avgEntry = spec.avgEntry ?? 10000;
  const avgExit = spec.avgExit ?? 10000;
  const direction = spec.direction ?? "LONG";
  const entryAt = iso(spec.entry);
  const exitAt = iso(spec.exit);
  const kind = spec.kind ?? "CE";
  const openSide = direction === "LONG" ? "BUY" : "SELL";
  const closeSide = direction === "LONG" ? "SELL" : "BUY";
  return {
    id: spec.id ?? `RT${seq}`,
    instrument: { underlying: "NIFTY", kind, ...(kind === "EQ" ? {} : { expiry: "2025-12-09" }) },
    symbol: `NIFTY-${kind}`,
    direction,
    quantity: qty,
    entryAt,
    exitAt,
    holdingMinutes: minutesBetween(entryAt, exitAt),
    avgEntryPaise: avgEntry,
    avgExitPaise: avgExit,
    grossPnlPaise: gross,
    legs: [
      { tradeId: `E${seq}`, side: openSide, qty, pricePaise: avgEntry, at: entryAt },
      { tradeId: `X${seq}`, side: closeSide, qty, pricePaise: avgExit, at: exitAt },
    ],
    isIntraday: entryAt.slice(0, 10) === exitAt.slice(0, 10),
    openedOnExpiryDay: spec.openedOnExpiryDay ?? false,
    closedByExpiry: false,
    chargesPaise: charges,
    chargesApprox: false,
    netPnlPaise: spec.net,
  };
}

/** n winning filler trips (+1000 each) on separate days in Nov 2025, 12:00-12:20, so no detector fires. */
export function fillers(n: number, net = 1000): NetRoundTrip[] {
  return Array.from({ length: n }, (_, i) => {
    const d = `2025-11-${String(i + 1).padStart(2, "0")}`;
    return trip({ net, entry: `${d} 12:00`, exit: `${d} 12:20` });
  });
}
