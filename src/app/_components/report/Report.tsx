"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useI18n } from "@/i18n";
import { track, tripBucket } from "@/lib/analytics";
import { formatSlot12h } from "@/lib/card";
import { formatSignedInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import type { ParseError } from "@/lib/types";
import { ShareCard } from "../card/ShareCard";
import { BetaFeedback } from "../beta/BetaFeedback";
import { ProSection } from "../pro/ProSection";
import { SignedText } from "../ui";
import { BreakevenMeter } from "./BreakevenMeter";
import { Hero } from "./Hero";
import { TiltMeter } from "./TiltMeter";
import { IssuesList } from "./IssuesList";
import { LeakList } from "./LeakList";
import { Notes } from "./Notes";
import { OpenPositions } from "./OpenPositions";
import { StatsGrid } from "./StatsGrid";
import { TripsTable } from "./TripsTable";
import { TrueCost } from "./TrueCost";
import { WhatIf } from "./WhatIf";

// Recharts is the biggest dependency; load it separately.
const Charts = dynamic(() => import("./Charts").then((m) => m.Charts), {
  ssr: false,
  loading: () => <div className="h-[44rem] border-t border-rule" />,
});

export function Report({
  report,
  issues,
  fileName,
}: {
  report: KundliReport;
  issues: ParseError[];
  fileName: string;
}) {
  const { t } = useI18n();
  const trips = report.roundTrips.length;

  useEffect(() => {
    track({ name: "report_viewed", props: { trips: tripBucket(trips) } });
  }, [trips]);

  if (report.roundTrips.length === 0) {
    return (
      <div data-testid="report" className="flex flex-col">
        <section className="flex flex-col gap-4 py-12 sm:py-16">
          <p className="font-mono text-xs text-muted">{fileName}</p>
          <h1 className="title-section">{t.open.onlyOpenTitle}</h1>
          <p className="max-w-2xl text-muted">{t.open.onlyOpenBody}</p>
        </section>
        <OpenPositions report={report} />
        <IssuesList issues={issues} />
      </div>
    );
  }

  return (
    <div data-testid="report" className="flex flex-col">
      <h1 className="sr-only">
        {t.meta.appName}: {fileName}
      </h1>
      <Hero report={report} />
      <BreakevenMeter report={report} />
      <TiltMeter report={report} />
      <LeakList report={report} />
      <WhatIf report={report} />
      <Charts report={report} />
      <StatsGrid report={report} />
      <TrueCost report={report} />
      <ShareCard report={report} />
      <OpenPositions report={report} />
      <TripsTable report={report} />
      <Notes report={report} />
      <IssuesList issues={issues} />
      <BetaFeedback report={report} />
      <WorkingLine report={report} />
      <ProSection />
    </div>
  );
}

/** Closing line: the strongest positive (best time slot) on the left, privacy on the right. */
function WorkingLine({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const best = report.series.slots.reduce<KundliReport["series"]["slots"][number] | null>(
    (b, s) => (s.netPnlPaise > 0 && (!b || s.netPnlPaise > b.netPnlPaise) ? s : b),
    null,
  );
  return (
    <div className="mt-8 flex flex-col gap-4 border-t border-ink py-6 text-[15px] sm:flex-row sm:justify-between sm:gap-10">
      <p>
        <span className="eyebrow mr-3">{t.footer.working}</span>
        {best ? (
          <SignedText
            text={t.footer.workingSlot(
              formatSlot12h(best.label),
              formatSignedInr(best.netPnlPaise),
            )}
          />
        ) : (
          <span className="text-muted">{t.footer.workingNone}</span>
        )}
      </p>
      <p className="text-muted sm:max-w-sm sm:text-right">{t.footer.privacy}</p>
    </div>
  );
}
