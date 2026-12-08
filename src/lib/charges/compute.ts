/**
 * Charges engine: trades -> executed orders -> per-order ChargesBreakdown (integer paise).
 *
 * ROUNDING RULE: each component of each order is rounded half-up to the paisa on its own
 * (brokerage, STT, exchange txn, SEBI, stamp), and GST is computed on the already-rounded
 * brokerage + exchange txn + SEBI and then rounded. `total` is the sum of the rounded components.
 * Real contract notes aggregate some components per day/segment before rounding, so a day's total
 * can differ from a contract note by a few paise. That is acceptable for this report.
 *
 * Out of scope (not computed): STT on options exercised at expiry, brokerage on expired/exercised
 * contracts, DP charges, call & trade fees, NSE IPFT, debit-balance and delayed-payment charges.
 */
import { parseFnoSymbol } from "../symbols";
import type { RawTrade } from "../types";
import { brokerageFor, type Order, type ProductKind } from "./brokerage";
import { applyRate } from "./math";
import { getRates, type RateSet } from "./rates";

export type ChargesBreakdown = {
  brokerage: number;
  stt: number;
  exchangeTxn: number;
  sebi: number;
  stampDuty: number;
  gst: number;
  total: number;
};

export type OrderCharges = {
  order: Order;
  charges: ChargesBreakdown;
  /**
   * Charges are approximate: the order is older than the oldest rate set (so the oldest set was used),
   * or the rate set's start date is unconfirmed.
   */
  chargesApprox: boolean;
  rateSource: string;
};

export type ChargesWarning = { orderId?: string; symbol?: string; message: string };

export type ChargesResult = {
  orders: OrderCharges[];
  total: ChargesBreakdown;
  warnings: ChargesWarning[];
  /** True if any order used rates not confirmed for its date */
  anyChargesApprox: boolean;
};

export const ZERO_CHARGES: ChargesBreakdown = {
  brokerage: 0,
  stt: 0,
  exchangeTxn: 0,
  sebi: 0,
  stampDuty: 0,
  gst: 0,
  total: 0,
};

export function addCharges(a: ChargesBreakdown, b: ChargesBreakdown): ChargesBreakdown {
  return {
    brokerage: a.brokerage + b.brokerage,
    stt: a.stt + b.stt,
    exchangeTxn: a.exchangeTxn + b.exchangeTxn,
    sebi: a.sebi + b.sebi,
    stampDuty: a.stampDuty + b.stampDuty,
    gst: a.gst + b.gst,
    total: a.total + b.total,
  };
}

function exchangeOf(exchange: string): "NSE" | "BSE" {
  const e = exchange.toUpperCase();
  return e === "BFO" || e === "BSE" ? "BSE" : "NSE";
}

/**
 * Group fills into executed orders by orderId. Fills of one order must share symbol and side;
 * if they don't (bad data), they are kept as separate orders and a warning is raised.
 */
export function buildOrders(trades: readonly RawTrade[]): {
  orders: Order[];
  warnings: ChargesWarning[];
} {
  const warnings: ChargesWarning[] = [];
  const map = new Map<string, Order>();
  const seenOrderKeys = new Map<string, string>();
  const kindCache = new Map<string, ProductKind | null>();

  const kindOf = (symbol: string): ProductKind | null => {
    if (!kindCache.has(symbol)) {
      const p = parseFnoSymbol(symbol);
      kindCache.set(
        symbol,
        !p.ok
          ? null
          : p.instrument.kind === "FUT"
            ? "FUT"
            : p.instrument.kind === "CE" || p.instrument.kind === "PE"
              ? "OPT"
              : null,
      );
    }
    return kindCache.get(symbol)!;
  };

  const sorted = [...trades].sort((a, b) =>
    a.executedAt < b.executedAt ? -1 : a.executedAt > b.executedAt ? 1 : 0,
  );
  const skippedSymbols = new Set<string>();

  for (const t of sorted) {
    const kind = kindOf(t.symbol);
    if (!kind) {
      if (!skippedSymbols.has(t.symbol)) {
        skippedSymbols.add(t.symbol);
        warnings.push({
          symbol: t.symbol,
          message: `${t.symbol}: not a recognised F&O contract; charges not computed`,
        });
      }
      continue;
    }
    const key = `${t.broker}|${t.orderId}|${t.symbol}|${t.side}`;
    const prev = seenOrderKeys.get(t.orderId);
    if (prev && prev !== key) {
      warnings.push({
        orderId: t.orderId,
        message: `Order ${t.orderId} has fills with different symbol/side; charged as separate orders`,
      });
    }
    seenOrderKeys.set(t.orderId, key);

    const existing = map.get(key);
    if (existing) {
      existing.quantity += t.quantity;
      existing.turnoverPaise += t.quantity * t.pricePaise;
      existing.tradeIds.push(t.tradeId);
    } else {
      map.set(key, {
        broker: t.broker,
        orderId: t.orderId,
        symbol: t.symbol,
        exchange: exchangeOf(t.exchange),
        side: t.side,
        kind,
        date: t.executedAt.slice(0, 10),
        quantity: t.quantity,
        turnoverPaise: t.quantity * t.pricePaise,
        tradeIds: [t.tradeId],
      });
    }
  }
  return { orders: [...map.values()], warnings };
}

/** Charges for one executed order under one rate set. */
export function computeOrderCharges(order: Order, rates: RateSet): ChargesBreakdown {
  const isOpt = order.kind === "OPT";
  const turnover = order.turnoverPaise;

  const brokerage = brokerageFor(order.broker, order, rates);

  const sttRule = isOpt ? rates.stt.options : rates.stt.futures;
  const stt = order.side === sttRule.side ? applyRate(turnover, sttRule.ppb) : 0;

  const txnRates = rates.exchangeTxn[order.exchange];
  const exchangeTxn = applyRate(turnover, isOpt ? txnRates.options : txnRates.futures);

  const sebi = applyRate(turnover, rates.sebiPpb);

  const stampRule = isOpt ? rates.stampDuty.options : rates.stampDuty.futures;
  const stampDuty = order.side === stampRule.side ? applyRate(turnover, stampRule.ppb) : 0;

  const gst = applyRate(brokerage + exchangeTxn + sebi, rates.gstPpb);

  return {
    brokerage,
    stt,
    exchangeTxn,
    sebi,
    stampDuty,
    gst,
    total: brokerage + stt + exchangeTxn + sebi + stampDuty + gst,
  };
}

export function computeCharges(
  trades: readonly RawTrade[],
  rateLookup: typeof getRates = getRates,
): ChargesResult {
  const { orders, warnings } = buildOrders(trades);
  let total = ZERO_CHARGES;
  let anyChargesApprox = false;
  const out: OrderCharges[] = orders.map((order) => {
    const { rates, exact } = rateLookup(order.date);
    const charges = computeOrderCharges(order, rates);
    total = addCharges(total, charges);
    if (!exact || !rates.effectiveFromConfirmed) anyChargesApprox = true;
    return {
      order,
      charges,
      chargesApprox: !exact || !rates.effectiveFromConfirmed,
      rateSource: `${rates.source} (read ${rates.readOn})`,
    };
  });
  return { orders: out, total, warnings, anyChargesApprox };
}
