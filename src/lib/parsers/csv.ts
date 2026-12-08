// Thin Papa Parse wrappers. Everything runs locally: the file is read in the browser
// (in a Web Worker) and never uploaded anywhere.
import Papa from "papaparse";

export type CsvTable = {
  headers: string[];
  rows: Record<string, string>[];
  /** Papa Parse structural problems (row is 1-based file row, 0 if unknown) */
  problems: { row: number; message: string }[];
};

// No function-valued options here: Papa Parse posts the config to a Web Worker in worker mode, and
// functions (e.g. transformHeader) can't be cloned into a worker, which made worker parsing fail.
// Header cleanup (BOM, whitespace) happens in toTable instead; row keys are normalised by the parsers.
const OPTIONS = {
  header: true,
  skipEmptyLines: true,
} as const;

const cleanHeader = (h: string) => h.replace(/^\uFEFF/, "").trim();

function toTable(result: Papa.ParseResult<Record<string, string>>): CsvTable {
  return {
    headers: (result.meta.fields ?? []).map(cleanHeader),
    rows: result.data,
    problems: result.errors.map((e) => ({
      row: typeof e.row === "number" ? e.row + 2 : 0,
      message: e.message,
    })),
  };
}

/** Parse CSV text synchronously (tests and scripts). */
export function parseCsvText(text: string): CsvTable {
  return toTable(Papa.parse<Record<string, string>>(text, OPTIONS));
}

/** Parse a File in the browser using a Web Worker. */
export function parseCsvFile(file: File): Promise<CsvTable> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      ...OPTIONS,
      worker: true,
      complete: (result) => resolve(toTable(result)),
      error: (err) => reject(err),
    });
  });
}
