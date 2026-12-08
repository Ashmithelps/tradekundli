"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useI18n } from "@/i18n";
import { track } from "@/lib/analytics";
import { DEMO_CSV_PATH, DEMO_FILE_NAME } from "@/lib/demo";
import { processTradebookFile, type PipelineResult } from "@/lib/pipeline";
import { formatDisplayDate } from "@/lib/time";
import type { FileInfo } from "./Header";
import { Landing } from "./Landing";
import { IssuesList } from "./report/IssuesList";
import { Shell } from "./Shell";
import { btn } from "./ui";

// The report (with Recharts and the share card) is only needed after an upload.
const loadReport = () => import("./report/Report");
const Report = dynamic(() => loadReport().then((m) => m.Report), {
  ssr: false,
  loading: () => <Spinner />,
});

function Spinner() {
  const { t } = useI18n();
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4 py-32">
      <span aria-hidden className="block h-px w-full bg-ink" />
      <p className="title-sub">{t.loading}</p>
    </div>
  );
}

type State =
  { status: "idle" } | { status: "loading" } | { status: "done"; result: PipelineResult };

export function KundliApp() {
  const { t } = useI18n();
  const [state, setState] = useState<State>({ status: "idle" });

  const run = async (getFile: () => Promise<File>, source: "file" | "demo") => {
    setState({ status: "loading" });
    void loadReport(); // fetch the report code while the file is parsed
    track({ name: "upload_started", props: { source } });
    let result: PipelineResult;
    try {
      result = await processTradebookFile(await getFile());
    } catch {
      result = { ok: false, fileName: "", problem: "read_failed", issues: [] };
    }
    if (!result.ok) track({ name: "upload_failed", props: { reason: result.problem } });
    setState({ status: "done", result });
  };

  const onFile = (file: File) => run(async () => file, "file");
  const onDemo = () =>
    run(async () => {
      // Same-origin GET of the synthetic demo file; nothing is sent.
      const res = await fetch(DEMO_CSV_PATH);
      if (!res.ok) throw new Error(`demo ${res.status}`);
      return new File([await res.blob()], DEMO_FILE_NAME, { type: "text/csv" });
    }, "demo");
  const reset = () => setState({ status: "idle" });
  const share = () => document.getElementById("share")?.scrollIntoView();

  let file: FileInfo | undefined;
  if (state.status === "done" && state.result.ok) {
    const { report, fileName } = state.result;
    file = {
      fileName,
      period: report.period
        ? `${formatDisplayDate(report.period.from)} – ${formatDisplayDate(report.period.to)}`
        : null,
      trips: report.stats.totalTrips,
    };
  }

  return (
    <Shell
      file={file}
      onReset={state.status === "done" ? reset : undefined}
      onShare={file && file.trips > 0 ? share : undefined}
    >
      {state.status === "idle" && <Landing onFile={onFile} onDemo={onDemo} />}

      {state.status === "loading" && <Spinner />}

      {state.status === "done" && !state.result.ok && (
        <div className="flex flex-col gap-10 pt-12 sm:pt-16">
          <div role="alert" data-testid="problem" className="flex flex-col gap-4">
            {state.result.fileName && (
              <p className="font-mono text-xs text-muted">{state.result.fileName}</p>
            )}
            <h1 className="title-section">{t.problems.title}</h1>
            <p className="max-w-2xl border-l-2 border-ink pl-4 text-lg">
              {t.problems[state.result.problem]}
            </p>
            <button type="button" onClick={reset} className={`${btn.solid} self-start`}>
              {t.problems.tryAgain}
            </button>
          </div>
          <IssuesList issues={state.result.issues} />
        </div>
      )}

      {state.status === "done" && state.result.ok && (
        <Report
          report={state.result.report}
          issues={state.result.issues}
          fileName={state.result.fileName}
        />
      )}
    </Shell>
  );
}
