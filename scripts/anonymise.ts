// Reads every CSV in fixtures/real/ and writes an anonymised copy to fixtures/anon/.
//  - keeps all columns and row order
//  - trade_id / order_id -> stable fake ids (same input -> same fake, across all files in a run)
//  - prices of each underlying scaled by one random factor in [0.97, 1.03] per file
//  - timestamps, quantities, symbols untouched
// Runs locally only. Nothing is sent anywhere.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import Papa from "papaparse";
import {
  findColumn,
  makeIdMapper,
  priceColumns,
  randomFactor,
  shiftPrice,
  underlyingOf,
} from "./lib/csv-tools";

const ROOT = process.cwd();
const IN_DIR = join(ROOT, "fixtures/real");
const OUT_DIR = join(ROOT, "fixtures/anon");

const mapTradeId = makeIdMapper("T");
const mapOrderId = makeIdMapper("O");

function anonymiseFile(name: string): void {
  const text = readFileSync(join(IN_DIR, name), "utf8").replace(/^\uFEFF/, "");
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });
  if (parsed.errors.length) {
    console.warn(
      `  ! ${name}: ${parsed.errors.length} parse warning(s), first: ${parsed.errors[0]?.message}`,
    );
  }
  const [headers, ...rows] = parsed.data;
  if (!headers) {
    console.warn(`  ! ${name}: empty file, skipped`);
    return;
  }

  const tradeIdx = findColumn(headers, ["trade_id", "tradeid", "trade_no", "trade_number"]);
  const orderIdx = findColumn(headers, ["order_id", "orderid", "order_no", "order_number"]);
  const symbolIdx = findColumn(headers, ["symbol", "tradingsymbol", "trading_symbol", "scrip"]);
  const priceIdxs = priceColumns(headers);

  for (const [label, idx] of [
    ["trade_id", tradeIdx],
    ["order_id", orderIdx],
    ["symbol", symbolIdx],
  ] as const) {
    if (idx === -1) console.warn(`  ! ${name}: no ${label} column found`);
  }
  if (priceIdxs.length === 0) console.warn(`  ! ${name}: no price column found`);

  const factors = new Map<string, number>();
  const factorFor = (underlying: string) => {
    let f = factors.get(underlying);
    if (f === undefined) {
      f = randomFactor();
      factors.set(underlying, f);
    }
    return f;
  };

  const out = rows.map((row) => {
    const r = [...row];
    if (tradeIdx !== -1 && r[tradeIdx] !== undefined) r[tradeIdx] = mapTradeId(r[tradeIdx]);
    if (orderIdx !== -1 && r[orderIdx] !== undefined) r[orderIdx] = mapOrderId(r[orderIdx]);
    const underlying = symbolIdx !== -1 ? underlyingOf(r[symbolIdx] ?? "") : "*";
    const factor = factorFor(underlying);
    for (const p of priceIdxs) {
      if (r[p] !== undefined) r[p] = shiftPrice(r[p], factor);
    }
    return r;
  });

  writeFileSync(join(OUT_DIR, name), Papa.unparse([headers, ...out]) + "\n", "utf8");
  console.log(`  ✓ ${name}: ${out.length} rows, ${factors.size} underlying(s) shifted`);
}

function main(): void {
  mkdirSync(IN_DIR, { recursive: true });
  mkdirSync(OUT_DIR, { recursive: true });
  const files = readdirSync(IN_DIR).filter((f) => f.toLowerCase().endsWith(".csv"));
  if (files.length === 0) {
    console.log(`No CSV files in ${IN_DIR}. Drop real tradebook CSVs there and re-run.`);
    return;
  }
  console.log(`Anonymising ${files.length} file(s) -> fixtures/anon/`);
  for (const f of files.sort()) anonymiseFile(f);
}

main();
