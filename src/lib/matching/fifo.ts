/**
 * FIFO round-trip matching.
 *
 * A round trip is one position cycle for a symbol: from flat, through any scale-ins and partial
 * exits, back to flat. Within a cycle, exits are matched to entry lots first-in-first-out, and
 * gross P&L is the sum of (exit - entry) x qty over the matched pieces, in integer paise.
 *
 *  - A trade that crosses zero (long 50, sell 100) closes the cycle and opens an opposite one (short 50).
 *  - Data that ends mid-cycle: the matched part becomes a round trip; the unmatched lots go to
 *    `openPositions` (excluded from P&L).
 *  - Options still open after their expiry (relative to `asOf`) are assumed to have expired
 *    worthless: closed at price 0 on expiry day 15:30 IST, with `closedByExpiry: true`.
 *    Futures past expiry are NOT auto-closed (settlement price unknown); they stay open, flagged.
 */
import { parseFnoSymbol, type Instrument } from "../symbols";
import { minutesBetween, toIstIso } from "../time";
import type { RawTrade, Side } from "../types";

export type Direction = "LONG" | "SHORT";

export type Leg = { tradeId: string; side: Side; qty: number; pricePaise: number; at: string };

export type RoundTrip = {
  id: string;
  instrument: Instrument;
  symbol: string;
  direction: Direction;
  quantity: number;
  entryAt: string;
  exitAt: string;
  holdingMinutes: number;
  /** Quantity-weighted averages, rounded to the nearest paisa (display only; P&L uses exact values) */
  avgEntryPaise: number;
  avgExitPaise: number;
  grossPnlPaise: number;
  legs: Leg[];
  isIntraday: boolean;
  openedOnExpiryDay: boolean;
  closedByExpiry: boolean;
};

export type OpenPosition = {
  symbol: string;
  instrument: Instrument;
  direction: Direction;
  quantity: number;
  avgEntryPaise: number;
  entryAt: string;
  legs: Leg[];
  /** Expiry is before `asOf` but the position could not be auto-closed (e.g. a future) */
  pastExpiry: boolean;
};

export type MatchWarning = { symbol: string; message: string };

export type MatchResult = {
  roundTrips: RoundTrip[];
  openPositions: OpenPosition[];
  warnings: MatchWarning[];
};

export type MatchOptions = {
  /**
   * IST date (YYYY-MM-DD) the data is considered complete up to, usually today.
   * Options with expiry strictly before this that are still open are closed as worthless.
   * Omit to disable expiry closing.
   */
  asOf?: string;
};

export const EXPIRY_CLOSE_TIME = "15:30:00";
export const EXPIRY_TRADE_ID = "EXPIRY";

type Lot = { tradeId: string; side: Side; qty: number; pricePaise: number; at: string };
type Match = { entry: Lot; exit: Lot; qty: number };
type Cycle = { direction: Direction; lots: Lot[]; matches: Match[] };

const byTimeThenId = (a: RawTrade, b: RawTrade) =>
  a.executedAt < b.executedAt
    ? -1
    : a.executedAt > b.executedAt
      ? 1
      : a.tradeId.localeCompare(b.tradeId, "en", { numeric: true });

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const opposite = (s: Side): Side => (s === "BUY" ? "SELL" : "BUY");

/** Merge matched pieces back into one leg per (tradeId, side), preserving chronological order. */
function legsOf(pieces: { lot: Lot; qty: number }[]): Leg[] {
  const out: Leg[] = [];
  const index = new Map<string, Leg>();
  for (const { lot, qty } of pieces) {
    const key = `${lot.side}:${lot.tradeId}`;
    const existing = index.get(key);
    if (existing) existing.qty += qty;
    else {
      const leg = {
        tradeId: lot.tradeId,
        side: lot.side,
        qty,
        pricePaise: lot.pricePaise,
        at: lot.at,
      };
      index.set(key, leg);
      out.push(leg);
    }
  }
  return out;
}

const sortLegs = (legs: Leg[]) => legs.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));

function buildRoundTrip(
  symbol: string,
  instrument: Instrument,
  direction: Direction,
  matches: Match[],
  seq: number,
): RoundTrip {
  const quantity = sum(matches.map((m) => m.qty));
  const entryValue = sum(matches.map((m) => m.qty * m.entry.pricePaise));
  const exitValue = sum(matches.map((m) => m.qty * m.exit.pricePaise));
  const entryLegs = legsOf(matches.map((m) => ({ lot: m.entry, qty: m.qty })));
  const exitLegs = legsOf(matches.map((m) => ({ lot: m.exit, qty: m.qty })));
  const entryAt = entryLegs.map((l) => l.at).sort()[0]!;
  const exitAt = exitLegs
    .map((l) => l.at)
    .sort()
    .at(-1)!;
  const closedByExpiry = exitLegs.some((l) => l.tradeId === EXPIRY_TRADE_ID);
  return {
    id: `${symbol}#${seq}`,
    instrument,
    symbol,
    direction,
    quantity,
    entryAt,
    exitAt,
    holdingMinutes: minutesBetween(entryAt, exitAt),
    avgEntryPaise: Math.round(entryValue / quantity),
    avgExitPaise: Math.round(exitValue / quantity),
    grossPnlPaise: direction === "LONG" ? exitValue - entryValue : entryValue - exitValue,
    legs: sortLegs([...entryLegs, ...exitLegs]),
    isIntraday: entryAt.slice(0, 10) === exitAt.slice(0, 10),
    openedOnExpiryDay:
      instrument.expiry !== undefined && entryAt.slice(0, 10) === instrument.expiry,
    closedByExpiry,
  };
}

/** Match one symbol's trades (already sorted). */
function matchSymbol(
  symbol: string,
  instrument: Instrument,
  trades: RawTrade[],
  opts: MatchOptions,
  warnings: MatchWarning[],
): { roundTrips: RoundTrip[]; openPositions: OpenPosition[] } {
  const roundTrips: RoundTrip[] = [];
  let cycle: Cycle | null = null;

  const apply = (t: Lot) => {
    let remaining = t.qty;
    if (cycle && t.side !== (cycle.direction === "LONG" ? "BUY" : "SELL")) {
      while (remaining > 0 && cycle.lots.length > 0) {
        const lot = cycle.lots[0]!;
        const qty = Math.min(lot.qty, remaining);
        cycle.matches.push({ entry: { ...lot }, exit: { ...t }, qty });
        lot.qty -= qty;
        remaining -= qty;
        if (lot.qty === 0) cycle.lots.shift();
      }
      if (cycle.lots.length === 0) {
        roundTrips.push(
          buildRoundTrip(symbol, instrument, cycle.direction, cycle.matches, roundTrips.length + 1),
        );
        cycle = null;
      }
    }
    if (remaining > 0) {
      cycle ??= { direction: t.side === "BUY" ? "LONG" : "SHORT", lots: [], matches: [] };
      cycle.lots.push({ ...t, qty: remaining });
    }
  };

  for (const t of trades) {
    apply({
      tradeId: t.tradeId,
      side: t.side,
      qty: t.quantity,
      pricePaise: t.pricePaise,
      at: t.executedAt,
    });
  }

  const expiry = instrument.expiry;
  const pastExpiry = Boolean(opts.asOf && expiry && expiry < opts.asOf);
  const isOption = instrument.kind === "CE" || instrument.kind === "PE";

  // Close options left open past expiry at 0 (assumed worthless).
  const open = cycle as Cycle | null;
  if (open && pastExpiry && isOption && expiry) {
    const qty = sum(open.lots.map((l) => l.qty));
    const side = opposite(open.lots[0]!.side);
    apply({
      tradeId: EXPIRY_TRADE_ID,
      side,
      qty,
      pricePaise: 0,
      at: toIstIso(expiry, EXPIRY_CLOSE_TIME),
    });
    if (instrument.expiryApprox) {
      warnings.push({
        symbol,
        message: `Closed as expired worthless using an approximate expiry (${expiry})`,
      });
    }
  }

  const openPositions: OpenPosition[] = [];
  const remaining = cycle as Cycle | null;
  if (remaining) {
    // The matched part of an unfinished cycle is realised; report it as its own round trip.
    if (remaining.matches.length > 0) {
      roundTrips.push(
        buildRoundTrip(
          symbol,
          instrument,
          remaining.direction,
          remaining.matches,
          roundTrips.length + 1,
        ),
      );
    }
    const qty = sum(remaining.lots.map((l) => l.qty));
    const value = sum(remaining.lots.map((l) => l.qty * l.pricePaise));
    openPositions.push({
      symbol,
      instrument,
      direction: remaining.direction,
      quantity: qty,
      avgEntryPaise: Math.round(value / qty),
      entryAt: remaining.lots[0]!.at,
      legs: remaining.lots.map((l) => ({ ...l })),
      pastExpiry,
    });
    if (pastExpiry) {
      warnings.push({
        symbol,
        message: `Still open after expiry ${expiry}; settlement price unknown, left open`,
      });
    }
  }

  return { roundTrips, openPositions };
}

export function matchFifo(trades: readonly RawTrade[], opts: MatchOptions = {}): MatchResult {
  const bySymbol = new Map<string, RawTrade[]>();
  for (const t of trades) {
    const list = bySymbol.get(t.symbol);
    if (list) list.push(t);
    else bySymbol.set(t.symbol, [t]);
  }

  const roundTrips: RoundTrip[] = [];
  const openPositions: OpenPosition[] = [];
  const warnings: MatchWarning[] = [];

  for (const [symbol, list] of [...bySymbol.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const sorted = [...list].sort(byTimeThenId);
    const expiryDate = sorted.find((t) => t.expiryDate)?.expiryDate;
    const parsed = parseFnoSymbol(symbol, { expiryDate });
    let instrument: Instrument;
    if (parsed.ok) {
      instrument = parsed.instrument;
    } else {
      // Still match (P&L doesn't depend on the symbol) but without expiry handling.
      instrument = { underlying: symbol, kind: "EQ" };
      warnings.push({ symbol, message: `${parsed.error.message}; treated as a plain instrument` });
    }
    const out = matchSymbol(symbol, instrument, sorted, opts, warnings);
    roundTrips.push(...out.roundTrips);
    openPositions.push(...out.openPositions);
  }

  roundTrips.sort((a, b) =>
    a.exitAt < b.exitAt ? -1 : a.exitAt > b.exitAt ? 1 : a.id.localeCompare(b.id),
  );
  return { roundTrips, openPositions, warnings };
}
