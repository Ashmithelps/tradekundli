// File -> KundliReport. Runs entirely in the browser; nothing is sent anywhere.
import { parseTradebook, type FormatProblem } from "./parsers";
import { parseCsvFile, type CsvTable } from "./parsers/csv";
import { generateReport, type KundliReport } from "./report/generate";
import { istDateOf } from "./time";
import type { ParseError } from "./types";
import { validateUploadFile, type UploadProblem } from "./upload";

export type PipelineProblem = UploadProblem | FormatProblem | "no_valid_trades" | "read_failed";

export type PipelineResult =
  | { ok: false; fileName: string; problem: PipelineProblem; issues: ParseError[] }
  | { ok: true; fileName: string; report: KundliReport; issues: ParseError[] };

/** Pure: an already-parsed CSV table -> report or problem. */
export function processTable(fileName: string, table: CsvTable, asOf: string): PipelineResult {
  const csvIssues: ParseError[] = table.problems.map((p) => ({
    row: p.row,
    severity: "warning",
    message: `CSV: ${p.message}`,
  }));
  const outcome = parseTradebook(table.headers, table.rows);
  if (!outcome.ok) return { ok: false, fileName, problem: outcome.problem, issues: csvIssues };

  const issues = [...csvIssues, ...outcome.errors].sort((a, b) => a.row - b.row);
  if (outcome.trades.length === 0)
    return { ok: false, fileName, problem: "no_valid_trades", issues };

  return { ok: true, fileName, report: generateReport(outcome.trades, asOf), issues };
}

/** Browser entry point: validate, parse in a worker, build the report. Never throws. */
export async function processTradebookFile(
  file: File,
  asOf: string = istDateOf(new Date()),
): Promise<PipelineResult> {
  const invalid = validateUploadFile(file);
  if (invalid) return { ok: false, fileName: file.name, problem: invalid, issues: [] };
  try {
    return processTable(file.name, await parseCsvFile(file), asOf);
  } catch {
    return { ok: false, fileName: file.name, problem: "read_failed", issues: [] };
  }
}
