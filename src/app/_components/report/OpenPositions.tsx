"use client";

import { useI18n } from "@/i18n";
import { formatInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { formatDisplayDateTime } from "@/lib/time";
import { Section } from "../ui";

export function OpenPositions({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  if (report.openPositions.length === 0) return null;
  return (
    <Section id="open" title={t.open.heading} subtitle={t.open.note}>
      <ul className="border-t border-ink">
        {report.openPositions.map((p) => (
          <li
            key={p.symbol}
            className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule py-3"
          >
            <span className="min-w-0">
              <span className="block font-mono text-sm break-all">{p.symbol}</span>
              <span className="block text-[13px] text-muted">
                {p.direction === "LONG" ? t.trips.long : t.trips.short} ·{" "}
                {p.quantity.toLocaleString("en-IN")} · {t.open.since}{" "}
                <span className="font-mono">{formatDisplayDateTime(p.entryAt)}</span>
              </span>
            </span>
            <span className="text-right">
              <span className="block text-[13px] text-muted">{t.open.avgEntry}</span>
              <span className="font-mono text-sm">{formatInr(p.avgEntryPaise)}</span>
              {p.pastExpiry && (
                <span className="ml-2 text-[13px] font-medium">{t.open.pastExpiry}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
