// Charges engine (brokerage, STT, exchange txn, SEBI, stamp, GST) with dated rate config.
export { allocateCharges, type AllocationResult, type NetRoundTrip } from "./allocate";
export { brokerageFor, type Order, type ProductKind } from "./brokerage";
export {
  addCharges,
  buildOrders,
  computeCharges,
  computeOrderCharges,
  ZERO_CHARGES,
  type ChargesBreakdown,
  type ChargesResult,
  type ChargesWarning,
  type OrderCharges,
} from "./compute";
export { applyRate, allocateProportionally } from "./math";
export { getRates, pct, perCrore, RATE_SETS, type RateSet, type RatesLookup } from "./rates";
export { chargesByMonth, type MonthlyCharges } from "./summary";
