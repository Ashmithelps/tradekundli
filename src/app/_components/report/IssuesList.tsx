"use client";

import { useI18n } from "@/i18n";
import type { ParseError } from "@/lib/types";

/** Row-level parse errors/warnings (the row messages themselves come from the parser, in English). */
export function IssuesList({ issues }: { issues: ParseError[] }) {
  const { t } = useI18n();
  if (issues.length === 0) return null;
  const errors = issues.filter((i) => i.severity === "error").length;
  return (
    <details className="border-t border-rule py-6">
      <summary className="tx inline-flex min-h-11 cursor-pointer items-center font-medium underline decoration-rule underline-offset-4 hover:decoration-ink">
        {t.notes.issues(errors, issues.length - errors)}
      </summary>
      <ul className="mt-3 flex max-h-72 flex-col overflow-y-auto border-t border-rule font-mono text-[13px]">
        {issues.map((i, k) => (
          <li
            key={k}
            className={`border-b border-rule py-1.5 ${i.severity === "error" ? "text-loss" : "text-muted"}`}
          >
            {i.row > 0 ? t.notes.row(i.row) : t.notes.file} · {i.severity === "error" ? "✕" : "!"}{" "}
            {i.message}
          </li>
        ))}
      </ul>
    </details>
  );
}
