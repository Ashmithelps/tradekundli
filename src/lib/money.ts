/**
 * Parse a rupee amount string into integer paise without going through a float.
 * Accepts "123.45", "0.05", "24500", "1,234.5", " 7.000000 " (extra decimals must be zero).
 * Returns null for blanks, negatives, junk, or more than 2 significant decimals.
 */
export function parseRupeesToPaise(value: string): number | null {
  const s = value.trim().replace(/,/g, "");
  const m = /^(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return null;
  const whole = m[1] ?? "0";
  const frac = m[2] ?? "";
  // Anything beyond 2 decimals must be zeros, otherwise we would silently round money.
  if (/[1-9]/.test(frac.slice(2))) return null;
  const paise = Number(whole) * 100 + Number(frac.slice(0, 2).padEnd(2, "0"));
  return Number.isSafeInteger(paise) ? paise : null;
}

/** Group digits Indian-style: 1234567 -> "12,34,567". */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

/** Format integer paise as ₹ with Indian grouping: 12345678 -> "₹1,23,456.78"; negatives use a real minus "−". */
export function formatInr(paise: number): string {
  const sign = paise < 0 ? "−" : "";
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rest = abs % 100;
  return `${sign}₹${groupIndian(String(rupees))}.${String(rest).padStart(2, "0")}`;
}

/** Whole rupees, rounded half away from zero: 297_049 -> "₹2,970"; −34_535 -> "−₹345". */
export function formatInrWhole(paise: number): string {
  const sign = paise < 0 ? -1 : 1;
  return formatInr(sign * Math.round(Math.abs(paise) / 100) * 100).replace(/\.00$/, "");
}

/** Like formatInr but always signed: +₹1,087.50 / −₹2,662.50 / ₹0.00. Uses a real minus sign. */
export function formatSignedInr(paise: number): string {
  if (paise === 0) return formatInr(0);
  return paise > 0 ? `+${formatInr(paise)}` : `−${formatInr(-paise)}`;
}

/**
 * Short Indian-style amount for chart axes: ₹950, ₹12.5K, ₹1.2L, ₹3.4Cr, with a real minus sign.
 * Display only (uses floats on a single value).
 */
export function formatInrCompact(paise: number): string {
  const sign = paise < 0 ? "−" : "";
  const r = Math.abs(paise) / 100;
  const fmt = (v: number, unit: string) => `${sign}₹${Number(v.toFixed(v < 10 ? 1 : 0))}${unit}`;
  if (r >= 1e7) return fmt(r / 1e7, "Cr");
  if (r >= 1e5) return fmt(r / 1e5, "L");
  if (r >= 1e3) return fmt(r / 1e3, "K");
  return `${sign}₹${Math.round(r)}`;
}

export type MoneyTone = "profit" | "loss" | "neutral";

/** Colour of a signed amount: profit above zero, loss below, neutral at exactly zero. */
export function moneyTone(paise: number): MoneyTone {
  return paise > 0 ? "profit" : paise < 0 ? "loss" : "neutral";
}
