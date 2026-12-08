"use client";

import { useI18n } from "@/i18n";
import { EVENT_NAMES } from "@/lib/analytics";
import { H2, Prose } from "./Prose";

export function PrivacyContent() {
  const { t } = useI18n();
  const p = t.privacy;
  return (
    <Prose title={p.title}>
      {p.sections.map((s) => (
        <section key={s.h} className="flex flex-col gap-2">
          <H2>{s.h}</H2>
          <p className="text-muted">{s.p}</p>
        </section>
      ))}
      <section className="flex flex-col gap-3">
        <H2>{p.analyticsTitle}</H2>
        <p className="text-muted">{p.analyticsIntro}</p>
        <dl className="border-t border-ink">
          {EVENT_NAMES.map((name) => (
            <div
              key={name}
              className="flex flex-col gap-1 border-b border-rule py-3 sm:flex-row sm:gap-6"
            >
              <dt className="shrink-0 font-mono text-sm sm:w-48">{name}</dt>
              <dd className="text-sm text-muted">{p.events[name]}</dd>
            </div>
          ))}
        </dl>
        <p className="text-muted">{p.refNote}</p>
        <p className="text-muted">{p.analyticsOff}</p>
      </section>
      <section className="flex flex-col gap-2">
        <H2>{p.formsTitle}</H2>
        <p className="text-muted">{p.formsBody}</p>
      </section>
    </Prose>
  );
}
