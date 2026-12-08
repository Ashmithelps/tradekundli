"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n";
import { formatInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { formatDisplayDate } from "@/lib/time";
import { Amount, Section } from "../ui";

/** One cell of the hairline grid: small label, 32px value, optional note. */
function Stat({ label, children, sub }: { label: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-rule py-6 sm:odd:border-r sm:odd:pr-6 sm:even:pl-6 sm:[&:last-child:nth-child(odd)]:border-r-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="text-[32px] leading-tight font-medium tracking-[-0.02em]">{children}</dd>
      {sub && <dd className="text-[13px] text-muted">{sub}</dd>}
    </div>
  );
}

function Pair({ a, b, aLabel, bLabel }: { a: number; b: number; aLabel: string; bLabel: string }) {
  return (
    <span className="flex flex-col gap-1 text-[24px]">
      <span className="flex items-baseline gap-3">
        <span className="w-14 text-[13px] font-normal text-muted">{aLabel}</span>
        <Amount paise={a} />
      </span>
      <span className="flex items-baseline gap-3">
        <span className="w-14 text-[13px] font-normal text-muted">{bLabel}</span>
        <Amount paise={b} />
      </span>
    </span>
  );
}

export function StatsGrid({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const s = report.stats;

  return (
    <Section id="stats" title={t.stats.heading}>
      <dl className="grid grid-cols-1 border-t border-ink sm:grid-cols-2">
        <Stat label={t.stats.winRate} sub={t.stats.winsLosses(s.winCount, s.lossCount)}>
          {Math.round(s.winRate * 100)}%
        </Stat>
        <Stat label={t.stats.expectancy}>
          <Amount paise={s.expectancyPaise} />
        </Stat>
        <Stat label={t.stats.avgWinLoss}>
          <Pair
            a={s.avgWinPaise}
            b={s.avgLossPaise}
            aLabel={t.stats.winShort}
            bLabel={t.stats.lossShort}
          />
        </Stat>
        <Stat label={t.stats.maxDrawdown}>
          <span className="text-loss">−{formatInr(s.maxDrawdownPaise)}</span>
        </Stat>
        <Stat label={t.stats.charges}>{formatInr(report.charges.total)}</Stat>
        <Stat
          label={t.stats.bestDay}
          sub={s.bestDay ? formatDisplayDate(s.bestDay.date) : undefined}
        >
          {s.bestDay ? <Amount paise={s.bestDay.netPnlPaise} /> : t.stats.none}
        </Stat>
        <Stat
          label={t.stats.worstDay}
          sub={s.worstDay ? formatDisplayDate(s.worstDay.date) : undefined}
        >
          {s.worstDay ? <Amount paise={s.worstDay.netPnlPaise} /> : t.stats.none}
        </Stat>
        <Stat label={t.stats.cePe}>
          <Pair a={s.ceNetPnlPaise} b={s.peNetPnlPaise} aLabel={t.stats.ce} bLabel={t.stats.pe} />
        </Stat>
        <Stat label={t.stats.expiryVsNormal}>
          <Pair
            a={s.expiryDayNetPnlPaise}
            b={s.otherDayNetPnlPaise}
            aLabel={t.stats.expiry}
            bLabel={t.stats.normal}
          />
        </Stat>
      </dl>
    </Section>
  );
}
