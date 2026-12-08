// Pluggable brokerage: one function per broker. Add Groww/Angel/Upstox/Dhan here in M9.
import type { Broker } from "../types";
import { applyRate } from "./math";
import type { RateSet } from "./rates";

export type ProductKind = "FUT" | "OPT";

/** One executed order (all its fills combined). */
export type Order = {
  broker: Broker;
  orderId: string;
  symbol: string;
  exchange: "NSE" | "BSE";
  side: "BUY" | "SELL";
  kind: ProductKind;
  /** IST date of the order (first fill), YYYY-MM-DD */
  date: string;
  quantity: number;
  /** Sum of qty x price over all fills: premium for options, contract value for futures */
  turnoverPaise: number;
  tradeIds: string[];
};

type BrokerageFn = (order: Order, rates: RateSet) => number;

const zerodha: BrokerageFn = (order, rates) => {
  const b = rates.brokerage.zerodha;
  if (order.kind === "OPT") return b.options.flatPaise;
  return Math.min(applyRate(order.turnoverPaise, b.futures.ppb), b.futures.capPaise);
};

const BROKERAGE: Record<Broker, BrokerageFn> = { zerodha };

/** Brokerage in paise for one executed order. */
export function brokerageFor(broker: Broker, order: Order, rates: RateSet): number {
  return BROKERAGE[broker](order, rates);
}
