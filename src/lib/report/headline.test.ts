import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvText } from "../parsers/csv";
import { processTable } from "../pipeline";
import { headline } from "./headline";
import type { KundliReport } from "./generate";

function report(file: string): KundliReport {
  const text = readFileSync(join(process.cwd(), "fixtures/synthetic", file), "utf8");
  const r = processTable(file, parseCsvText(text), "2026-12-08");
  if (!r.ok) throw new Error(r.problem);
  return r.report;
}

describe("hero headline", () => {
  it("disciplined trader (profit, no habit leaks): charges share of gross profit", () => {
    const r = report("03_disciplined_trader.csv");
    expect(r.stats.netPnlPaise).toBeGreaterThan(0);
    const h = headline(r);
    expect(h.kind).toBe("profitClean");
    if (h.kind !== "profitClean") return;
    expect(h.chargesPctOfGross).toBe(
      Math.round((r.stats.totalChargesPaise / r.stats.grossPnlPaise) * 100),
    );
    expect(h.chargesPctOfGross).toBeGreaterThan(0);
  });

  it("expiry gambler (net loss): keeps the loss wording with the top habits", () => {
    const r = report("02_expiry_gambler.csv");
    expect(r.stats.netPnlPaise).toBeLessThan(0);
    const h = headline(r);
    expect(h.kind).toBe("lossHabits");
    if (h.kind !== "lossHabits") return;
    expect(h.names.map((l) => l.id)).toEqual(
      r.leaks
        .filter((l) => l.evidence.length > 0)
        .slice(0, 2)
        .map((l) => l.id),
    );
    expect(h.amountPaise).toBe(r.uniqueLeakImpactPaise);
  });

  it("profit with a habit: names the biggest habit and its cost", () => {
    const r = report("03_disciplined_trader.csv");
    const leak = {
      id: "revenge",
      title: { en: "Revenge trading", hi: "Revenge trading" },
      summary: { en: "", hi: "" },
      impactPaise: 12345,
      occurrences: 5,
      evidence: ["x"],
      severity: "low" as const,
      confidence: "high" as const,
    };
    const h = headline({ ...r, leaks: [leak, ...r.leaks] });
    expect(h).toEqual({ kind: "profitLeak", leak, impactPaise: 12345 });
  });

  it("few trips wins over everything", () => {
    expect(headline(report("nifty_intraday_simple.csv")).kind).toBe("few");
  });
});
