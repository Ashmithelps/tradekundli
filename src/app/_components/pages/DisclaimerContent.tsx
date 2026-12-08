"use client";

import { useI18n } from "@/i18n";
import { Prose } from "./Prose";

export function DisclaimerContent() {
  const { t } = useI18n();
  return (
    <Prose title={t.disclaimer.title}>
      <ul className="flex flex-col border-t border-ink">
        {t.disclaimer.points.map((p) => (
          <li key={p} className="border-b border-rule py-4 text-lg">
            {p}
          </li>
        ))}
      </ul>
    </Prose>
  );
}
