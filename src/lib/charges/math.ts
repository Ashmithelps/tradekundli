const BILLION = 1_000_000_000n;

/**
 * round(amountPaise * ppb / 1e9), half-up, in exact integer arithmetic.
 * BigInt because futures turnover (paise) x ppb can exceed 2^53.
 */
export function applyRate(amountPaise: number, ppb: number): number {
  if (amountPaise < 0 || ppb < 0) throw new Error("applyRate(): negative input");
  const product = BigInt(amountPaise) * BigInt(ppb);
  return Number((product + BILLION / 2n) / BILLION);
}

/**
 * Split `total` into integer parts proportional to `weights` (largest-remainder method), so the parts
 * always sum exactly to `total`. Ties go to the earlier index.
 */
export function allocateProportionally(total: number, weights: readonly number[]): number[] {
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (sumW <= 0) return weights.map(() => 0);
  const T = BigInt(total);
  const W = BigInt(sumW);
  const parts = weights.map((w) => (T * BigInt(w)) / W);
  const remainders = weights.map((w, i) => ({ i, r: (T * BigInt(w)) % W }));
  let left = total - parts.reduce((a, b) => a + Number(b), 0);
  remainders.sort((a, b) => (b.r > a.r ? 1 : b.r < a.r ? -1 : a.i - b.i));
  for (const { i } of remainders) {
    if (left <= 0) break;
    parts[i]! += 1n;
    left--;
  }
  return parts.map(Number);
}
