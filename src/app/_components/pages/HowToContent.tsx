"use client";

import { useI18n } from "@/i18n";
import { H2, Prose } from "./Prose";

export function HowToContent() {
  const { t } = useI18n();
  const h = t.howTo;
  return (
    <Prose title={h.title}>
      <p className="text-lg text-muted">{h.intro}</p>

      <section aria-labelledby="zerodha-h" className="flex flex-col gap-4">
        <H2>
          <span id="zerodha-h">{h.zerodha}</span>
        </H2>
        <ol className="flex flex-col border-t border-ink">
          {h.steps.map((s, i) => (
            <li key={s} className="flex items-baseline gap-4 border-b border-rule py-4">
              <span aria-hidden className="w-8 shrink-0 font-mono text-sm text-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-lg">{s}</span>
            </li>
          ))}
        </ol>
        <div>
          <p className="eyebrow">{h.tipsTitle}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
            {h.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="others-h" className="flex flex-col gap-4">
        <H2>
          <span id="others-h">{h.others}</span>
        </H2>
        <p className="text-muted">{h.othersNote}</p>
        <ul className="grid grid-cols-1 border-t border-ink sm:grid-cols-2 sm:gap-x-6">
          {h.brokers.map((b) => (
            <li key={b} className="flex items-baseline justify-between border-b border-rule py-4">
              <span className="title-row">{b}</span>
              <span className="text-[13px] text-muted">{h.comingSoon}</span>
            </li>
          ))}
        </ul>
      </section>
    </Prose>
  );
}
