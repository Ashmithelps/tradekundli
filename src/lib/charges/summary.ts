import { addCharges, ZERO_CHARGES, type ChargesBreakdown, type OrderCharges } from "./compute";

export type MonthlyCharges = { month: string; orders: number; charges: ChargesBreakdown };

/** Charges grouped by IST calendar month (YYYY-MM) of the order, oldest first. */
export function chargesByMonth(orders: readonly OrderCharges[]): MonthlyCharges[] {
  const map = new Map<string, MonthlyCharges>();
  for (const oc of orders) {
    const month = oc.order.date.slice(0, 7);
    const m = map.get(month) ?? { month, orders: 0, charges: ZERO_CHARGES };
    map.set(month, { month, orders: m.orders + 1, charges: addCharges(m.charges, oc.charges) });
  }
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}
