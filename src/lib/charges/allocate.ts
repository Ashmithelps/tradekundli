import type { OpenPosition, RoundTrip } from "../matching";
import type { OrderCharges } from "./compute";
import { allocateProportionally } from "./math";

export type NetRoundTrip = RoundTrip & {
  chargesPaise: number;
  netPnlPaise: number;
  /** True if any order this round trip used had approximate charges (see OrderCharges.chargesApprox) */
  chargesApprox: boolean;
};

export type AllocationResult = {
  roundTrips: NetRoundTrip[];
  /** Charges of entry orders whose quantity is still open (not in any round trip's net P&L) */
  openPositionChargesPaise: number;
};

/**
 * Spread each order's total charges over the round trips (and open positions) that used its fills,
 * proportionally by quantity. Largest-remainder rounding keeps every order's split exact, so
 * sum(round trip charges) + open position charges == sum(order charges).
 * Synthetic expiry legs (no order) carry no charges.
 */
export function allocateCharges(
  roundTrips: readonly RoundTrip[],
  openPositions: readonly OpenPosition[],
  orderCharges: readonly OrderCharges[],
): AllocationResult {
  const OPEN = -1;
  // tradeId -> order index
  const orderOfTrade = new Map<string, number>();
  orderCharges.forEach((oc, i) => oc.order.tradeIds.forEach((id) => orderOfTrade.set(id, i)));

  // order index -> (holder -> qty), holder = round trip index or OPEN
  const usage = new Map<number, Map<number, number>>();
  const use = (tradeId: string, holder: number, qty: number) => {
    const o = orderOfTrade.get(tradeId);
    if (o === undefined) return;
    const m = usage.get(o) ?? new Map<number, number>();
    m.set(holder, (m.get(holder) ?? 0) + qty);
    usage.set(o, m);
  };
  roundTrips.forEach((rt, i) => rt.legs.forEach((l) => use(l.tradeId, i, l.qty)));
  openPositions.forEach((p) => p.legs.forEach((l) => use(l.tradeId, OPEN, l.qty)));

  const charges = roundTrips.map(() => 0);
  const approx = roundTrips.map(() => false);
  let open = 0;
  for (const [o, holders] of usage) {
    const entries = [...holders.entries()];
    const parts = allocateProportionally(
      orderCharges[o]!.charges.total,
      entries.map(([, q]) => q),
    );
    entries.forEach(([holder], k) => {
      if (holder === OPEN) open += parts[k]!;
      else {
        charges[holder]! += parts[k]!;
        if (orderCharges[o]!.chargesApprox) approx[holder] = true;
      }
    });
  }

  return {
    roundTrips: roundTrips.map((rt, i) => ({
      ...rt,
      chargesPaise: charges[i]!,
      netPnlPaise: rt.grossPnlPaise - charges[i]!,
      chargesApprox: approx[i]!,
    })),
    openPositionChargesPaise: open,
  };
}
