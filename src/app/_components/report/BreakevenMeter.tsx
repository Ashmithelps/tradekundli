"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { useI18n } from "@/i18n";
import { breakeven, pctRounded, type Breakeven, type BreakevenBasis } from "@/lib/metrics";
import { formatInrWhole } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { Section } from "../ui";

const TICKS = [0, 25, 50, 75, 100];

/** Horizontal position for a label at `pct`, kept inside the scale near the ends. */
function labelPos(pct: number): CSSProperties {
  const shift = pct < 8 ? "0%" : pct > 92 ? "-100%" : "-50%";
  return { left: `${pct}%`, transform: `translateX(${shift})` };
}

function Scale({
  need,
  have,
  muted,
  rel,
}: {
  need: number;
  have: number;
  muted: boolean;
  rel: string;
}) {
  const { t } = useI18n();
  const below = have < need;
  const lo = Math.min(need, have);
  const hi = Math.max(need, have);
  const markColor = muted ? "var(--muted)" : "var(--ink)";

  return (
    <div
      role="img"
      aria-label={t.breakeven.scaleLabel(need, have, rel)}
      className="relative h-32 w-full select-none"
    >
      {/* Needed: label + solid triangle pointing down at the line */}
      <span
        aria-hidden
        className="absolute top-0 font-mono text-xs whitespace-nowrap"
        style={{ ...labelPos(need), color: markColor }}
      >
        {t.breakeven.needed(need)}
      </span>
      <svg
        aria-hidden
        width="14"
        height="10"
        viewBox="0 0 14 10"
        className="absolute top-[26px] -translate-x-1/2"
        style={{ left: `${need}%` }}
      >
        <path d="M0 0 H14 L7 10 Z" fill={markColor} />
      </svg>

      {/* Gap between the two markers */}
      {hi > lo && (
        <span
          aria-hidden
          className="absolute top-[36px] h-4 -translate-y-1/2"
          style={{
            left: `${lo}%`,
            width: `${hi - lo}%`,
            background: below ? "var(--loss)" : "var(--profit)",
            opacity: 0.15,
          }}
        />
      )}

      {/* The 0-100% line and its ticks */}
      <span aria-hidden className="absolute top-[36px] right-0 left-0 h-px bg-ink" />
      {TICKS.map((x) => (
        <span key={x} aria-hidden>
          <span className="absolute top-[32px] h-2 w-px bg-ink" style={{ left: `${x}%` }} />
          <span className="absolute top-[100px] font-mono text-xs text-muted" style={labelPos(x)}>
            {x}%
          </span>
        </span>
      ))}

      {/* You: hollow circle on the line + label under it */}
      <span
        aria-hidden
        className="absolute top-[36px] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-paper"
        style={{ left: `${have}%`, borderColor: markColor }}
      />
      <span
        aria-hidden
        className="absolute top-[52px] font-mono text-xs whitespace-nowrap"
        style={{ ...labelPos(have), color: markColor }}
      >
        {t.breakeven.you(have)} · {rel}
      </span>
    </div>
  );
}

function Summary({ b }: { b: Breakeven }) {
  const { t } = useI18n();
  const need = pctRounded(b.breakevenWinRate ?? 0);
  const have = pctRounded(b.winRate);
  const gap = have - need;
  const rel =
    gap < 0 ? t.breakeven.belowTag(-gap) : gap > 0 ? t.breakeven.aboveTag(gap) : t.breakeven.atTag;
  const sentence =
    gap < 0
      ? t.breakeven.below(need, have)
      : gap > 0
        ? t.breakeven.above(gap, need, have)
        : t.breakeven.at(need);
  const low = b.confidence === "low";

  return (
    <div className="flex flex-col gap-6">
      <p className={`max-w-2xl text-xl leading-snug sm:text-2xl ${low ? "text-muted" : ""}`}>
        {sentence}
      </p>
      <div className={low ? "opacity-70" : ""}>
        <Scale need={need} have={have} muted={low} rel={rel} />
      </div>
      {low && <p className="text-[13px] text-muted">{t.breakeven.lowConfidence}</p>}
    </div>
  );
}

export function BreakevenMeter({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const [basis, setBasis] = useState<BreakevenBasis>("net");
  const results = useMemo(
    () => ({
      net: breakeven(report.roundTrips, "net"),
      gross: breakeven(report.roundTrips, "gross"),
    }),
    [report.roundTrips],
  );
  const b = results[basis];

  return (
    <Section id="breakeven" title={t.breakeven.heading}>
      <div className="flex flex-col gap-6">
        <div role="group" aria-label={t.breakeven.basisLabel} className="flex gap-4">
          {(["net", "gross"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={basis === k}
              onClick={() => setBasis(k)}
              className={`tx inline-flex min-h-11 items-center font-medium underline underline-offset-4 ${
                basis === k
                  ? "text-ink decoration-ink decoration-2"
                  : "text-muted decoration-transparent hover:text-ink hover:decoration-rule"
              }`}
            >
              {t.breakeven[k]}
            </button>
          ))}
          <span className="self-center text-[13px] text-muted">{t.breakeven.basisNote[basis]}</span>
        </div>

        {b.status === "ok" ? (
          <Summary b={b} />
        ) : (
          <p className="max-w-2xl text-xl leading-snug text-muted">
            {b.status === "noWins"
              ? t.breakeven.noWins
              : b.status === "noLosses"
                ? t.breakeven.noLosses
                : t.breakeven.empty}
          </p>
        )}

        {b.status !== "empty" && (
          <div className="flex flex-col gap-1 border-t border-rule pt-4">
            {b.payoffRatio !== null && (
              <p>
                {t.breakeven.averages(
                  formatInrWhole(b.avgWinPaise),
                  formatInrWhole(b.avgLossPaise),
                  b.payoffRatio.toFixed(2),
                )}
              </p>
            )}
            {b.status === "ok" && b.avgWinNeededPaise !== null && (
              <p>{t.breakeven.needWin(formatInrWhole(b.avgWinNeededPaise))}</p>
            )}
            {b.scratches > 0 && (
              <p className="text-[13px] text-muted">{t.breakeven.scratches(b.scratches)}</p>
            )}
          </div>
        )}
      </div>
    </Section>
  );
}
