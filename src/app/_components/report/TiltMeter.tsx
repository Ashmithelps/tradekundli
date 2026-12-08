"use client";

import { useId, useMemo, useState } from "react";
import { useI18n } from "@/i18n";
import {
  pctRounded,
  tilt,
  TILT_MIN_TRADES,
  tripSizePaise,
  type Tilt,
  type TiltGroup,
} from "@/lib/metrics";
import { formatInrWhole } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { formatDisplayDateTime } from "@/lib/time";
import { Amount, Section, textLink } from "../ui";

const ratioText = (r: number) => r.toFixed(1);

function Bars({ x, muted }: { x: Tilt; muted: boolean }) {
  const { t } = useI18n();
  const normal = x.baseline.medianSizePaise;
  const after = x.afterLoss.medianSizePaise;
  const max = Math.max(normal ?? 0, after ?? 0);
  const row = (label: string, g: TiltGroup, color: string) => {
    const v = g.medianSizePaise;
    return (
      <div className="flex flex-col gap-1.5">
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 pl-3">
          <span className="font-medium">{label}</span>
          <span className="font-mono text-[13px] text-muted">
            {t.tilt.barValue(v === null ? t.tilt.none : formatInrWhole(v), g.trades)}
          </span>
        </p>
        <div className="h-3 w-full">
          <div
            className="h-3"
            style={{
              width: v === null || max === 0 ? 0 : `${Math.max(1, (v / max) * 100)}%`,
              background: muted ? "var(--rule)" : color,
            }}
          />
        </div>
      </div>
    );
  };
  return (
    <div
      role="img"
      aria-label={t.tilt.barsAria(
        normal === null ? t.tilt.none : formatInrWhole(normal),
        after === null ? t.tilt.none : formatInrWhole(after),
      )}
      className="flex flex-col gap-4 border-l border-ink py-1"
    >
      {/* Both bars start on the same left baseline (the 1px ink rule) and share one scale. */}
      <div aria-hidden className="flex flex-col gap-4">
        {row(t.tilt.normal, x.baseline, "var(--faint)")}
        {row(t.tilt.afterLoss, x.afterLoss, "var(--ink)")}
      </div>
    </div>
  );
}

function Stats({ x }: { x: Tilt }) {
  const { t } = useI18n();
  const min = (m: number | null) => (m === null ? t.tilt.none : t.tilt.minutes(Math.round(m)));
  const cell = "flex flex-col gap-1 border-b border-rule py-3";
  return (
    <dl className="grid grid-cols-1 border-t border-ink sm:grid-cols-3 sm:gap-x-6">
      <div className={cell}>
        <dt className="text-[13px] text-muted">{t.tilt.timeTitle}</dt>
        <dd>{t.tilt.vs(min(x.afterLoss.medianGapMin), min(x.baseline.medianGapMin))}</dd>
      </div>
      <div className={cell}>
        <dt className="text-[13px] text-muted">{t.tilt.winTitle}</dt>
        <dd>
          {t.tilt.vs(`${pctRounded(x.afterLoss.winRate)}%`, `${pctRounded(x.baseline.winRate)}%`)}
        </dd>
      </div>
      <div className={cell}>
        <dt className="text-[13px] text-muted">{t.tilt.netTitle}</dt>
        <dd>
          <Amount paise={x.afterLoss.netPaise} className="font-mono" />
        </dd>
      </div>
    </dl>
  );
}

function Examples({ x, report }: { x: Tilt; report: KundliReport }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const byId = useMemo(() => new Map(report.roundTrips.map((r) => [r.id, r])), [report]);
  const trips = x.examples.flatMap((id) => byId.get(id) ?? []);
  const normal = x.baseline.medianSizePaise;
  if (trips.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`${textLink} self-start`}
      >
        {open ? t.tilt.hideExamples : t.tilt.showExamples}{" "}
        <span aria-hidden>{open ? "↑" : "→"}</span>
      </button>
      {open && (
        <ul id={panelId} className="max-w-3xl border-t border-rule">
          {trips.map((rt) => {
            const size = tripSizePaise(rt);
            return (
              <li
                key={rt.id}
                className="flex flex-col gap-1 border-b border-rule py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <span className="flex min-w-0 flex-col font-mono text-[13px] sm:flex-row sm:gap-3">
                  <span className="text-muted">{formatDisplayDateTime(rt.entryAt)}</span>
                  <span className="break-all">{rt.symbol}</span>
                </span>
                <span className="flex items-baseline justify-between gap-4 font-mono text-[13px]">
                  <span>
                    {normal
                      ? t.tilt.exampleSize(formatInrWhole(size), ratioText(size / normal))
                      : formatInrWhole(size)}
                  </span>
                  <Amount paise={rt.netPnlPaise} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function TiltMeter({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const x = useMemo(() => tilt(report.roundTrips), [report.roundTrips]);
  const low = x.level === "not_enough_data";
  const revengeRank = report.hasEnoughTripsForLeaks
    ? report.leaks.findIndex((l) => l.id === "revenge") + 1
    : 0;

  const answer = low
    ? t.tilt.notEnough(x.afterLoss.trades, x.baseline.trades, TILT_MIN_TRADES)
    : x.level === "steady"
      ? t.tilt.steady
      : t.tilt.answer(
          ratioText(x.sizeRatio!),
          t.tilt.minutes(Math.round(x.afterLoss.medianGapMin ?? 0)),
        );

  return (
    <Section
      id="tilt"
      title={t.tilt.heading}
      aside={
        <span className={`eyebrow ${x.level === "high" || x.level === "some" ? "!text-ink" : ""}`}>
          {t.tilt.levels[x.level]}
        </span>
      }
    >
      <div className={`flex flex-col gap-6 ${low ? "opacity-70" : ""}`}>
        <p className={`max-w-2xl text-xl leading-snug sm:text-2xl ${low ? "text-muted" : ""}`}>
          {answer}
        </p>
        {revengeRank > 0 && (
          <a href="#leak-revenge" className={`${textLink} self-start`}>
            {t.tilt.samePattern(revengeRank)} <span aria-hidden>↑</span>
          </a>
        )}
        {(x.baseline.medianSizePaise !== null || x.afterLoss.medianSizePaise !== null) && (
          <div className="flex max-w-3xl flex-col gap-2">
            <Bars x={x} muted={low} />
            <p className="text-[13px] text-muted">{t.tilt.sizeNote}</p>
          </div>
        )}
        {!low && <Stats x={x} />}
        {!low && <Examples x={x} report={report} />}
        {x.futuresExcluded > 0 && (
          <p className="text-[13px] text-muted">{t.tilt.futures(x.futuresExcluded)}</p>
        )}
      </div>
    </Section>
  );
}
