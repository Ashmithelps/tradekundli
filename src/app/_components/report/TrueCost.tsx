"use client";

import { useI18n } from "@/i18n";
import type { ChargesBreakdown } from "@/lib/charges";
import { formatInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { Amount, Section } from "../ui";

const COMPONENTS: (keyof ChargesBreakdown)[] = [
  "brokerage",
  "stt",
  "exchangeTxn",
  "sebi",
  "stampDuty",
  "gst",
];

export function TrueCost({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const { grossPnlPaise, totalChargesPaise, netPnlPaise } = report.stats;

  const step = (label: string, node: React.ReactNode, op?: string) => (
    <div className="flex flex-1 flex-col gap-2 border-b border-rule py-5 sm:border-b-0 sm:border-l sm:px-6 sm:py-0 sm:first:border-l-0 sm:first:pl-0">
      <span className="text-[13px] text-muted">
        {op && (
          <span aria-hidden className="mr-2 font-mono">
            {op}
          </span>
        )}
        {label}
      </span>
      <span className="text-[32px] leading-tight font-medium tracking-[-0.02em]">{node}</span>
    </div>
  );

  return (
    <Section id="truecost" title={t.trueCost.heading}>
      <p className="max-w-2xl text-xl">
        {t.trueCost.line(
          formatInr(report.charges.total),
          formatInr(Math.abs(netPnlPaise)),
          netPnlPaise >= 0,
        )}
      </p>
      <div className="flex flex-col border-t border-ink pt-0 sm:flex-row sm:pt-6">
        {step(t.trueCost.gross, <Amount paise={grossPnlPaise} />)}
        {step(
          t.trueCost.charges,
          <span className="text-loss">−{formatInr(totalChargesPaise)}</span>,
          "−",
        )}
        {step(t.trueCost.net, <Amount paise={netPnlPaise} />, "=")}
      </div>

      <div className="flex flex-col gap-3 pt-4">
        <h3 className="eyebrow">{t.trueCost.breakdown}</h3>
        <dl className="grid grid-cols-1 border-t border-rule sm:grid-cols-3 sm:gap-x-6">
          {COMPONENTS.map((k) => (
            <div key={k} className="flex justify-between gap-2 border-b border-rule py-2">
              <dt className="text-muted">{t.trueCost.components[k]}</dt>
              <dd className="font-mono text-sm">{formatInr(report.charges[k])}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-between border-b border-ink py-2 font-medium">
          <span>{t.trueCost.components.total}</span>
          <span className="font-mono">{formatInr(report.charges.total)}</span>
        </div>
        {report.openPositionChargesPaise > 0 && (
          <p className="text-[13px] text-muted">
            {t.trueCost.openCharges(formatInr(report.openPositionChargesPaise))}
          </p>
        )}
        <p className="text-[13px] text-muted">
          {t.trueCost.exercisedStt} {t.trueCost.notIncluded}
        </p>
      </div>
    </Section>
  );
}
