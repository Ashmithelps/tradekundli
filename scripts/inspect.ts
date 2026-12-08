// Prints a structural summary of each CSV in fixtures/anon/ (or a dir passed as argv[2])
// and writes it into docs/csv-notes.md between the GENERATED markers.
// Everything outside the markers (e.g. "Open questions") is preserved.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";
import Papa from "papaparse";
import {
  coarseSymbolPattern,
  findColumn,
  normaliseDate,
  symbolShape,
  valueShape,
} from "./lib/csv-tools";

const ROOT = process.cwd();
const DIR = join(ROOT, process.argv[2] ?? "fixtures/anon");
const NOTES = join(ROOT, "docs/csv-notes.md");
const BEGIN = "<!-- BEGIN GENERATED (scripts/inspect.ts) -->";
const END = "<!-- END GENERATED -->";

const countBy = (values: string[]) => {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};
const fmtCounts = (entries: [string, number][]) =>
  entries.length
    ? entries.map(([v, n]) => `\`${v || "(blank)"}\` (${n})`).join(", ")
    : "_column not found_";
const cell = (s: string) => s.replace(/\|/g, "\\|");

function inspectFile(path: string): string {
  const name = relative(ROOT, path);
  const text = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });
  const [headers = [], ...rows] = parsed.data;
  const col = (cands: string[]) => {
    const i = findColumn(headers, cands);
    return i === -1 ? [] : rows.map((r) => (r[i] ?? "").trim());
  };

  const lines: string[] = [`### \`${name}\``, ""];
  lines.push(`- **Rows:** ${rows.length}`);
  if (parsed.errors.length)
    lines.push(
      `- **Parse warnings:** ${parsed.errors.length} (first: ${parsed.errors[0]?.message})`,
    );
  lines.push(`- **Columns (${headers.length}):** ${headers.map((h) => `\`${h}\``).join(", ")}`);

  lines.push("", "**First 3 rows**", "");
  lines.push(`| ${headers.map(cell).join(" | ")} |`);
  lines.push(`| ${headers.map(() => "---").join(" | ")} |`);
  for (const r of rows.slice(0, 3))
    lines.push(`| ${headers.map((_, i) => cell(r[i] ?? "")).join(" | ")} |`);

  lines.push("", "**Distinct values**", "");
  lines.push(`- segment: ${fmtCounts(countBy(col(["segment"])))}`);
  lines.push(`- exchange: ${fmtCounts(countBy(col(["exchange"])))}`);
  lines.push(
    `- trade_type: ${fmtCounts(countBy(col(["trade_type", "buy_sell", "side", "transaction_type"])))}`,
  );

  const dates = col(["trade_date", "date"])
    .map(normaliseDate)
    .filter((d): d is string => d !== null)
    .sort();
  lines.push(
    `- date range: ${dates.length ? `${dates[0]} → ${dates[dates.length - 1]}` : "_no recognisable date column_"}`,
  );

  // Value shapes of any date/time-like column, to pin down formats.
  for (const [i, h] of headers.entries()) {
    if (!/date|time|expiry/i.test(h)) continue;
    lines.push(
      `- shapes of \`${h}\`: ${fmtCounts(countBy(rows.map((r) => valueShape((r[i] ?? "").trim()))))}`,
    );
  }

  // Partial fills: orders that have more than one trade row.
  const orders = col(["order_id"]);
  if (orders.length) {
    const multi = countBy(orders.filter(Boolean)).filter(([, n]) => n > 1);
    lines.push(
      `- orders with >1 trade row (partial fills): ${multi.length} of ${new Set(orders).size} orders` +
        (multi.length ? `, max rows per order: ${multi[0]?.[1]}` : ""),
    );
  }

  const symbols = col(["symbol", "tradingsymbol", "trading_symbol"]);
  lines.push("", "**Symbol patterns**", "");
  lines.push(`- coarse: ${fmtCounts(countBy(symbols.map(coarseSymbolPattern)))}`);
  lines.push(`- shapes: ${fmtCounts(countBy(symbols.map(symbolShape)))}`);
  lines.push("");
  return lines.join("\n");
}

function main(): void {
  const files = existsSync(DIR)
    ? readdirSync(DIR)
        .filter((f) => f.toLowerCase().endsWith(".csv"))
        .sort()
    : [];
  const body = files.length
    ? files.map((f) => inspectFile(join(DIR, f))).join("\n")
    : `_No CSV files found in \`${relative(ROOT, DIR)}/\`. Run \`pnpm anonymise\` after placing real tradebooks in \`fixtures/real/\`._\n`;
  const generated = `${BEGIN}\n\n## Generated summary (${relative(ROOT, DIR)}/)\n\n${body}\n${END}`;

  console.log(body);

  mkdirSync(join(ROOT, "docs"), { recursive: true });
  const existing = existsSync(NOTES) ? readFileSync(NOTES, "utf8") : "";
  let next: string;
  if (existing.includes(BEGIN) && existing.includes(END)) {
    const before = existing.slice(0, existing.indexOf(BEGIN));
    const after = existing.slice(existing.indexOf(END) + END.length);
    next = before + generated + after;
  } else {
    next = `# CSV notes\n\n${generated}\n${existing ? `\n${existing}` : ""}`;
  }
  writeFileSync(NOTES, next, "utf8");
  console.log(`\nWrote ${relative(ROOT, NOTES)}`);
}

main();
