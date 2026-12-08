// Pure helpers shared by scripts/anonymise.ts and scripts/inspect.ts.
// Dev tooling only: never imported by the app.

/** Index of the first header matching any candidate name (case/space-insensitive), or -1. */
export function findColumn(headers: readonly string[], candidates: readonly string[]): number {
  const norm = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
  const wanted = candidates.map(norm);
  return headers.findIndex((h) => wanted.includes(norm(h)));
}

/** Indices of every header that looks like a price column (e.g. "price", "trade_price"). */
export function priceColumns(headers: readonly string[]): number[] {
  return headers.flatMap((h, i) => (/price/i.test(h) ? [i] : []));
}

/**
 * Underlying name from an F&O symbol: the leading run of letters/&/- before the first digit.
 * "NIFTY24D1924000CE" -> "NIFTY", "M&M24DECFUT" -> "M&M". Falls back to the whole symbol.
 */
export function underlyingOf(symbol: string): string {
  const s = symbol.trim().toUpperCase();
  const m = /^([A-Z&-]+?)(?=\d)/.exec(s);
  return m?.[1] ?? s;
}

/** Parse a non-negative decimal string like "123.45" into integer paise. Returns null if invalid. */
export function toPaise(value: string): number | null {
  const m = /^\s*(\d+)(?:\.(\d*))?\s*$/.exec(value);
  if (!m) return null;
  const rupees = Number(m[1]);
  const frac = (m[2] ?? "").padEnd(3, "0");
  // Round half-up on the third decimal digit.
  const paise = Number(frac.slice(0, 2)) + (Number(frac[2]) >= 5 ? 1 : 0);
  return rupees * 100 + paise;
}

export function formatPaise(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return `${rupees}.${String(rest).padStart(2, "0")}`;
}

/**
 * Scale a price string by `factor`, rounded to the 5-paise tick and never below one tick
 * for a non-zero price. Empty or non-numeric values are returned unchanged.
 * (Single-value scaling; this is not summed money, so float multiply is acceptable here.)
 */
export function shiftPrice(value: string, factor: number): string {
  const paise = toPaise(value);
  if (paise === null) return value;
  if (paise === 0) return formatPaise(0);
  const scaled = Math.max(5, Math.round((paise * factor) / 5) * 5);
  return formatPaise(scaled);
}

/** Returns a function mapping each distinct input id to a stable fake id: PREFIX000001, ... */
export function makeIdMapper(prefix: string): (id: string) => string {
  const seen = new Map<string, string>();
  return (id: string) => {
    if (id.trim() === "") return id;
    let fake = seen.get(id);
    if (!fake) {
      fake = `${prefix}${String(seen.size + 1).padStart(6, "0")}`;
      seen.set(id, fake);
    }
    return fake;
  };
}

/** Random factor in [min, max]. `rand` is injectable for tests. */
export function randomFactor(min = 0.97, max = 1.03, rand: () => number = Math.random): number {
  return min + (max - min) * rand();
}

/** Coarse symbol pattern: "NIFTY24D1924000CE" -> "NIFTY..CE", "BANKNIFTY24DECFUT" -> "BANKNIFTY..FUT". */
export function coarseSymbolPattern(symbol: string): string {
  const s = symbol.trim().toUpperCase();
  const u = underlyingOf(s);
  if (u === s) return s;
  const suffix = /(CE|PE|FUT)$/.exec(s)?.[1] ?? "";
  return `${u}..${suffix}`;
}

/**
 * Fine symbol shape, to tell weekly from monthly formats apart:
 * "NIFTY24D1924000CE" -> "NIFTY 99A9999999 CE", "NIFTY24DEC24000CE" -> "NIFTY 99AAA99999 CE".
 */
export function symbolShape(symbol: string): string {
  const s = symbol.trim().toUpperCase();
  const u = underlyingOf(s);
  if (u === s) return s;
  const suffix = /(CE|PE|FUT)$/.exec(s)?.[1] ?? "";
  const middle = s.slice(u.length, s.length - suffix.length);
  return `${u} ${valueShape(middle)}${suffix ? ` ${suffix}` : ""}`;
}

/** Shape of any value: digits -> 9, letters -> A, other characters kept. "2024-12-19T09:20" -> "9999-99-99A99:99". */
export function valueShape(value: string): string {
  return value.replace(/\d/g, "9").replace(/[A-Za-z]/g, "A");
}

/** Normalise common date formats to YYYY-MM-DD for min/max. Returns null if unrecognised. */
export function normaliseDate(value: string): string | null {
  const v = value.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})[-/](\d{2})[-/](\d{4})/.exec(v);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
}
