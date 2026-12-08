"use client";

import { useId, useState } from "react";
import { useI18n, type Lang } from "@/i18n";
import type { NetRoundTrip } from "@/lib/charges";
import type { Leak } from "@/lib/leaks";
import type { KundliReport } from "@/lib/report";
import { formatDisplayDateTime } from "@/lib/time";
import { Amount, Section, textLink } from "../ui";

const MAX_EVIDENCE = 8;

function LeakRow({
  leak,
  rank,
  maxImpact,
  trips,
  lang,
}: {
  leak: Leak;
  rank: number;
  maxImpact: number;
  trips: Map<string, NetRoundTrip>;
  lang: Lang;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const evidence = leak.evidence.map((id) => trips.get(id)).filter((x): x is NetRoundTrip => !!x);
  const width = maxImpact > 0 ? Math.max(1, Math.round((leak.impactPaise / maxImpact) * 100)) : 0;

  return (
    <li id={`leak-${leak.id}`} className="scroll-mt-6 border-t border-rule py-6 first:border-ink">
      <div className="grid grid-cols-[2.5rem_1fr] gap-x-4 gap-y-3 sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,14rem)_9rem] sm:items-baseline sm:gap-x-6">
        <span aria-hidden className="font-mono text-sm text-muted">
          {String(rank).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <h3 className="title-row">{leak.title[lang]}</h3>
          <p className="mt-1 text-muted">{leak.summary[lang]}</p>
          <p className="mt-1 text-[13px] text-muted">
            {t.leaks.severity[leak.severity]}
            {leak.confidence === "low" && <> · {t.leaks.lowConfidence}</>}
          </p>
        </div>
        <div aria-hidden className="col-start-2 h-2 w-full self-center bg-track sm:col-start-auto">
          <div className="h-2 bg-loss" style={{ width: `${width}%` }} />
        </div>
        <p className="col-start-2 font-mono text-lg sm:col-start-auto sm:text-right">
          <span className="sr-only">{t.leaks.impact}: </span>
          <Amount paise={-leak.impactPaise} />
        </p>
      </div>

      <div className="mt-2 pl-[calc(2.5rem+1rem)] sm:pl-[calc(3rem+1.5rem)]">
        {evidence.length > 0 ? (
          <>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((o) => !o)}
              className={textLink}
            >
              {open ? t.leaks.hideTrades : t.leaks.seeTrades(evidence.length)}{" "}
              <span aria-hidden>{open ? "↑" : "→"}</span>
            </button>
            {open && (
              <ul id={panelId} className="mt-2 max-w-2xl border-t border-rule">
                {evidence.slice(0, MAX_EVIDENCE).map((rt) => (
                  <li
                    key={rt.id}
                    className="flex items-baseline justify-between gap-4 border-b border-rule py-2"
                  >
                    <span className="flex min-w-0 flex-col font-mono text-[13px] sm:flex-row sm:gap-3">
                      <span className="text-muted">{formatDisplayDateTime(rt.entryAt)}</span>
                      <span className="break-all">{rt.symbol}</span>
                    </span>
                    <Amount paise={rt.netPnlPaise} className="shrink-0 font-mono text-[13px]" />
                  </li>
                ))}
                {evidence.length > MAX_EVIDENCE && (
                  <li className="py-2 text-[13px] text-muted">
                    {t.leaks.moreTrades(evidence.length - MAX_EVIDENCE)}
                  </li>
                )}
              </ul>
            )}
          </>
        ) : (
          <p className="text-[13px] text-muted">{t.leaks.noEvidence}</p>
        )}
      </div>
    </li>
  );
}

export function LeakList({ report }: { report: KundliReport }) {
  const { t, lang } = useI18n();
  const trips = new Map(report.roundTrips.map((rt) => [rt.id, rt]));

  if (!report.hasEnoughTripsForLeaks) {
    return (
      <Section id="leaks" title={t.leaks.heading}>
        <p className="max-w-2xl text-muted">
          {t.leaks.hidden(report.stats.totalTrips, report.minTripsForLeaks)}
        </p>
      </Section>
    );
  }

  const maxImpact = Math.max(0, ...report.leaks.map((l) => l.impactPaise));
  return (
    <Section id="leaks" title={t.leaks.heading} subtitle={t.leaks.subheading}>
      {report.leaks.length === 0 ? (
        <p className="text-muted">{t.leaks.none}</p>
      ) : (
        <ol>
          {report.leaks.map((l, i) => (
            <LeakRow
              key={l.id}
              leak={l}
              rank={i + 1}
              maxImpact={maxImpact}
              trips={trips}
              lang={lang}
            />
          ))}
        </ol>
      )}
    </Section>
  );
}
