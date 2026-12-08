"use client";

import { useI18n } from "@/i18n";
import type { KundliReport } from "@/lib/report";

export function Notes({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const { notes } = report;
  return (
    <aside
      aria-label={t.notes.heading}
      className="flex flex-col gap-3 border-t border-rule py-8 text-[15px]"
    >
      <h2 className="eyebrow">{t.notes.heading}</h2>
      <ul className="flex max-w-3xl list-disc flex-col gap-1.5 pl-5 text-muted marker:text-muted">
        {notes.chargesApprox && <li className="text-ink">{t.notes.chargesApprox}</li>}
        {notes.heldToExpiry.length > 0 && (
          <li className="text-ink">
            {t.notes.heldToExpiry}{" "}
            <span className="text-muted">
              {t.notes.heldToExpiryList(notes.heldToExpiry.join(", "))}
            </span>
          </li>
        )}
        <li>{t.notes.method}</li>
        {notes.other.map((w, i) => (
          <li key={i} className="font-mono text-[13px]">
            {w.symbol}: {w.message}
          </li>
        ))}
      </ul>
    </aside>
  );
}
