"use client";

import { Fragment } from "react";
import { useI18n, type Lang } from "@/i18n";
import type { Leak } from "@/lib/leaks";
import { formatInr, formatSignedInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { splitDecimals } from "../ui";

/** English titles read mid-sentence in lower case ("revenge trading"); acronyms stay. */
function nameOf(leak: Leak, lang: Lang): string {
  const s = leak.title[lang];
  if (lang !== "en" || !/^[A-Z][a-z]/.test(s)) return s;
  return s[0]!.toLowerCase() + s.slice(1);
}

/** Fills {a}/{b} with leak names in the loss colour and sets the amount in medium weight. */
function Sentence({
  template,
  a,
  b,
  amount,
}: {
  template: string;
  a: string;
  b?: string;
  amount?: string;
}) {
  const parts = template.split(/(\{a\}|\{b\}|₹[\d,]+\.\d{2})/);
  return (
    <>
      {parts.map((p, i) =>
        p === "{a}" || p === "{b}" ? (
          <span key={i} className="text-loss">
            {p === "{a}" ? a : b}
          </span>
        ) : amount && p === amount ? (
          <span key={i} className="font-medium">
            {p}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

function ScoreBlock({ score }: { score: number | null }) {
  const { t } = useI18n();
  const pct = score === null ? 0 : Math.max(0, Math.min(100, score));
  return (
    <div className="flex flex-col gap-3 border-t border-rule pt-6 sm:col-span-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
      <p className="eyebrow">{t.hero.score}</p>
      <p
        className="flex items-baseline gap-2"
        aria-label={score === null ? t.hero.scoreNAAria : t.hero.scoreAria(score)}
      >
        <span aria-hidden className="text-[64px] leading-none font-medium tracking-[-0.03em]">
          {score ?? "—"}
        </span>
        <span aria-hidden className="text-[24px] text-faint">
          / 100
        </span>
      </p>
      <div aria-hidden className="h-1 w-full bg-track">
        <div className="h-1 bg-ink" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-muted">{score === null ? t.hero.scoreNA : t.hero.scoreExplain}</p>
    </div>
  );
}

export function Hero({ report }: { report: KundliReport }) {
  const { t, lang } = useI18n();
  const { stats } = report;
  const habits = report.leaks.filter((l) => l.evidence.length > 0);
  const [whole, decimals] = splitDecimals(formatSignedInr(stats.netPnlPaise));

  let sentence: React.ReactNode;
  if (!report.hasEnoughTripsForLeaks)
    sentence = t.hero.fewTripsLine(stats.totalTrips, report.minTripsForLeaks);
  else if (report.uniqueLeakImpactPaise > 0 && habits.length > 0) {
    const amount = formatInr(report.uniqueLeakImpactPaise);
    const [first, second] = habits;
    sentence =
      second !== undefined ? (
        <Sentence
          template={t.hero.leadTwo(amount, habits.length)}
          a={nameOf(first!, lang)}
          b={nameOf(second, lang)}
          amount={amount}
        />
      ) : (
        <Sentence
          template={t.hero.leadOne(amount, habits.length)}
          a={nameOf(first!, lang)}
          amount={amount}
        />
      );
  } else if (report.leaks.length > 0) {
    const [first, second] = report.leaks;
    sentence =
      second !== undefined ? (
        <Sentence template={t.hero.topLeaksTwo} a={nameOf(first!, lang)} b={nameOf(second, lang)} />
      ) : (
        <Sentence template={t.hero.topLeaksOne} a={nameOf(first!, lang)} />
      );
  } else sentence = t.hero.noLeakLine;

  return (
    <section
      aria-label={t.hero.netLabel}
      className="grid grid-cols-1 gap-10 py-12 sm:grid-cols-12 sm:gap-6 sm:py-16"
    >
      <div className="flex min-w-0 flex-col gap-5 sm:col-span-8">
        <p className="eyebrow">
          {t.hero.netLabel} · {t.hero.afterCharges}
        </p>
        <p className="title-hero break-words">
          {whole}
          <span className="text-faint">{decimals}</span>
        </p>
        <p className="max-w-2xl text-xl leading-snug sm:text-2xl">{sentence}</p>
      </div>
      <ScoreBlock score={report.hasEnoughTripsForLeaks ? report.score : null} />
    </section>
  );
}
