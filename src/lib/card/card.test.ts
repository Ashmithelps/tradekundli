import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Leak } from "../leaks";
import { parseCsvText } from "../parsers/csv";
import { processTable } from "../pipeline";
import type { KundliReport } from "../report";
import { formatSlot12h, selectBadges } from "./badges";
import { buildCardData, formatPeriodMonths, percent } from "./cardData";
import { cardFileName } from "./file";

function fixtureReport(f: string): KundliReport {
  const table = parseCsvText(readFileSync(join(process.cwd(), "fixtures/synthetic", f), "utf8"));
  const r = processTable(f, table, "2026-12-04");
  if (!r.ok) throw new Error(`fixture ${f} failed: ${r.problem}`);
  return r.report;
}

const base = fixtureReport("nifty_intraday_simple.csv");

function leak(id: string, impactPaise: number, extra: Partial<Leak> = {}): Leak {
  return {
    id,
    title: { en: id, hi: id },
    summary: { en: id, hi: id },
    impactPaise,
    occurrences: 5,
    evidence: id === "charges_drag" ? [] : ["RT1"],
    severity: "medium",
    confidence: "high",
    ...extra,
  };
}

/** A report with enough trips and exactly these leaks (in the report's own order: by impact). */
function withLeaks(leaks: Leak[], over: Partial<KundliReport> = {}): KundliReport {
  return {
    ...base,
    hasEnoughTripsForLeaks: true,
    leaks: [...leaks].sort((a, b) => b.impactPaise - a.impactPaise),
    uniqueLeakImpactPaise: 50_000,
    uniqueLeakTripCount: 1,
    score: 72,
    ...over,
  };
}

const ids = (r: KundliReport) => selectBadges(r).map((b) => `${b.kind}:${b.id}`);

describe("selectBadges", () => {
  it("top 3 leaks by impact when 3 or more were found", () => {
    const r = withLeaks([
      leak("overtrading", 30_000),
      leak("revenge", 90_000),
      leak("charges_drag", 10_000),
      leak("expiry_otm", 60_000),
    ]);
    expect(ids(r)).toEqual(["leak:revenge", "leak:expiry_otm", "leak:overtrading"]);
  });

  it("confident leaks come before low-confidence ones, whatever the impact", () => {
    const r = withLeaks([
      leak("revenge", 90_000, { confidence: "low" }),
      leak("holding_losers", 20_000),
      leak("bad_hours", 15_000, { metrics: { slots: "14:15–14:45, 10:15–10:45" } }),
      leak("overtrading", 5_000),
    ]);
    const badges = selectBadges(r);
    expect(badges.map((b) => b.id)).toEqual(["holding_losers", "bad_hours", "overtrading"]);
    expect(badges[1]).toMatchObject({ kind: "leak", slot: "2:15–2:45 PM" });
  });

  it("fills with positive badges for habits not found, in fixed order", () => {
    const r = withLeaks([leak("revenge", 40_000)]);
    expect(ids(r)).toEqual(["leak:revenge", "clean:overtrading", "clean:holding_losers"]);
  });

  it("no leaks at all: 3 positive badges, Disciplined first", () => {
    const r = withLeaks([], { uniqueLeakImpactPaise: 0, uniqueLeakTripCount: 0, score: 100 });
    expect(ids(r)).toEqual(["clean:revenge", "clean:overtrading", "clean:holding_losers"]);
  });

  it("a low-confidence leak is still a leak, so no positive badge for that habit", () => {
    const r = withLeaks([leak("revenge", 1_000, { confidence: "low" })]);
    expect(ids(r)).toEqual(["leak:revenge", "clean:overtrading", "clean:holding_losers"]);
    expect(selectBadges(r)[0]).toMatchObject({ lowConfidence: true });
  });

  it("too few round trips: no badges (nothing was checked)", () => {
    expect(base.hasEnoughTripsForLeaks).toBe(false);
    expect(selectBadges(base)).toEqual([]);
  });

  it("demo month fixture: top 3 confident leaks by impact", () => {
    const r = fixtureReport("demo_month.csv");
    const expected = [...r.leaks]
      .sort(
        (a, b) =>
          Number(a.confidence === "low") - Number(b.confidence === "low") ||
          b.impactPaise - a.impactPaise,
      )
      .slice(0, 3)
      .map((l) => l.id);
    expect(selectBadges(r).map((b) => b.id)).toEqual(expected);
    expect(selectBadges(r).every((b) => b.kind === "leak")).toBe(true);
  });
});

describe("buildCardData", () => {
  const r = withLeaks([leak("revenge", 40_000), leak("overtrading", 20_000)], {
    uniqueLeakTripCount: 2,
  });

  it("hidden amounts: no rupee value anywhere", () => {
    const d = buildCardData(r, { hideAmounts: true });
    expect(d.netPnlPaise).toBeNull();
    expect(d.punchline).toEqual({ kind: "leak", habits: 2, amountPaise: null, tripPct: 67 });
    for (const b of d.badges) if (b.kind === "leak") expect(b.impactPaise).toBeNull();
  });

  it("shown amounts: net P&L, punchline amount and badge impacts present", () => {
    const d = buildCardData(r, { hideAmounts: false });
    expect(d.netPnlPaise).toBe(base.stats.netPnlPaise);
    expect(d.punchline).toMatchObject({ kind: "leak", amountPaise: 50_000 });
    expect(d.badges[0]).toMatchObject({ kind: "leak", id: "revenge", impactPaise: 40_000 });
  });

  it("score, win rate and period", () => {
    const d = buildCardData(r, { hideAmounts: true });
    expect(d.score).toBe(72);
    expect(d.winRatePct).toBe(Math.round(base.stats.winRate * 100));
    expect(d.period).toBe("Dec 2025");
  });

  it("few trips: no score, few-trips punchline", () => {
    const d = buildCardData(base, { hideAmounts: true });
    expect(d.score).toBeNull();
    expect(d.badges).toEqual([]);
    expect(d.punchline).toEqual({ kind: "few", trips: 3, minTrips: 10 });
  });

  it("break-even line: shown with enough trips, hidden when confidence is low", () => {
    const demo = buildCardData(fixtureReport("demo_month.csv"), { hideAmounts: true });
    expect(demo.breakeven).not.toBeNull();
    expect(demo.breakeven!.havePct).toBe(demo.winRatePct);
    expect(demo.breakeven!.needPct).toBeGreaterThan(demo.breakeven!.havePct);
    expect(buildCardData(base, { hideAmounts: true }).breakeven).toBeNull();
  });

  it("tilt level: present with enough after-loss trips, null otherwise", () => {
    expect(buildCardData(fixtureReport("01_revenge_trader.csv"), { hideAmounts: true }).tilt).toBe(
      "high",
    );
    expect(buildCardData(base, { hideAmounts: true }).tilt).toBeNull();
  });

  it("no habits: clean punchline", () => {
    const d = buildCardData(withLeaks([], { uniqueLeakImpactPaise: 0 }), { hideAmounts: false });
    expect(d.punchline).toEqual({ kind: "clean" });
  });
});

describe("helpers", () => {
  it("formatPeriodMonths", () => {
    expect(formatPeriodMonths("2026-11-03", "2026-11-28")).toBe("Nov 2026");
    expect(formatPeriodMonths("2025-11-05", "2025-12-16")).toBe("Nov–Dec 2025");
    expect(formatPeriodMonths("2025-12-05", "2026-01-16")).toBe("Dec 2025 – Jan 2026");
  });
  it("formatSlot12h", () => {
    expect(formatSlot12h("09:15–09:45")).toBe("9:15–9:45 AM");
    expect(formatSlot12h("11:45–12:15")).toBe("11:45 AM–12:15 PM");
    expect(formatSlot12h("12:15–12:45")).toBe("12:15–12:45 PM");
    expect(formatSlot12h("15:15–15:30")).toBe("3:15–3:30 PM");
    expect(formatSlot12h("odd")).toBe("odd");
  });
  it("percent never rounds to 0 or 100 unless exact", () => {
    expect(percent(1, 300)).toBe(1);
    expect(percent(299, 300)).toBe(99);
    expect(percent(0, 10)).toBe(0);
    expect(percent(10, 10)).toBe(100);
    expect(percent(1, 0)).toBe(0);
  });
  it("cardFileName", () => {
    expect(cardFileName("Nov–Dec 2025", "story")).toBe("tradekundli-nov-dec-2025-story.png");
    expect(cardFileName(null, "portrait")).toBe("tradekundli-kundli-portrait.png");
  });
});
