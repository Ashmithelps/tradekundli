"use client";

import { useI18n } from "@/i18n";
import { formatInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { formatDisplayDateTime, formatDuration } from "@/lib/time";
import { Amount } from "../ui";

export function TripsTable({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  if (report.roundTrips.length === 0) return null;
  const th = "px-3 py-2 text-[13px] font-medium whitespace-nowrap first:pl-0";
  const td = "px-3 py-2 first:pl-0";

  return (
    <details className="group border-t border-rule py-6">
      <summary className="tx inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium underline decoration-rule underline-offset-4 hover:decoration-ink">
        {t.trips.show(report.roundTrips.length)}{" "}
        <span aria-hidden className="group-open:hidden">
          →
        </span>
        <span aria-hidden className="hidden group-open:inline">
          ↑
        </span>
      </summary>
      <div className="mt-4 max-h-[32rem] overflow-auto border-t border-ink">
        <table className="w-full min-w-[820px] text-left">
          <caption className="sr-only">{t.trips.heading}</caption>
          <thead className="sticky top-0 bg-paper text-muted">
            <tr className="border-b border-rule">
              <th className={th}>{t.trips.symbol}</th>
              <th className={th}>{t.trips.side}</th>
              <th className={`${th} text-right`}>{t.trips.qty}</th>
              <th className={th}>{t.trips.entry}</th>
              <th className={th}>{t.trips.exit}</th>
              <th className={th}>{t.trips.held}</th>
              <th className={`${th} text-right`}>{t.trips.gross}</th>
              <th className={`${th} text-right`}>{t.trips.charges}</th>
              <th className={`${th} text-right`}>{t.trips.net}</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[13px]">
            {report.roundTrips.map((rt) => (
              <tr key={rt.id} className="border-b border-rule">
                <td className={td}>{rt.symbol}</td>
                <td className={td}>{rt.direction === "LONG" ? t.trips.long : t.trips.short}</td>
                <td className={`${td} text-right`}>{rt.quantity.toLocaleString("en-IN")}</td>
                <td className={`${td} whitespace-nowrap text-muted`}>
                  {formatDisplayDateTime(rt.entryAt)}
                </td>
                <td className={`${td} whitespace-nowrap text-muted`}>
                  {formatDisplayDateTime(rt.exitAt)}
                  {rt.closedByExpiry && (
                    <span className="ml-2 font-sans text-ink">· {t.trips.expiredBadge}</span>
                  )}
                </td>
                <td className={`${td} whitespace-nowrap`}>{formatDuration(rt.holdingMinutes)}</td>
                <td className={`${td} text-right`}>
                  <Amount paise={rt.grossPnlPaise} />
                </td>
                <td className={`${td} text-right text-muted`}>
                  {formatInr(rt.chargesPaise)}
                  {rt.chargesApprox && <span className="ml-1">({t.trips.approxMark})</span>}
                </td>
                <td className={`${td} text-right font-medium`}>
                  <Amount paise={rt.netPnlPaise} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
