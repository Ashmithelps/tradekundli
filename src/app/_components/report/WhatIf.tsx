"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n";
import { formatInr, formatSignedInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";
import { formatDisplayDateTime } from "@/lib/time";
import {
  DEFAULT_FORM,
  formFromRules,
  groupSkipped,
  mergeEquity,
  noRules,
  RULE_INPUT,
  RULE_ORDER,
  rulesFromForm,
  simulate,
  suggestRules,
  type RuleForm,
  type RuleId,
  type WhatIfResult,
} from "@/lib/whatif";
import { Amount, HeroAmount, Section, SignedText, Switch, textLink } from "../ui";

// Recharts is loaded separately, like the other charts.
const WhatIfChart = dynamic(() => import("./WhatIfChart").then((m) => m.WhatIfChart), {
  ssr: false,
  loading: () => null,
});

/** Number inputs wait this long after the last keystroke before the replay runs. */
const DEBOUNCE_MS = 200;

const pct = (r: number) => `${Math.round(r * 100)}%`;

function RuleRow({
  id,
  form,
  invalid,
  onToggle,
  onValue,
}: {
  id: RuleId;
  form: RuleForm;
  invalid: boolean;
  onToggle: (id: RuleId, on: boolean) => void;
  onValue: (id: RuleId, value: string) => void;
}) {
  const { t } = useI18n();
  const uid = useId();
  const kind = RULE_INPUT[id];
  const copy = t.whatIf.rules[id];
  const { on, value } = form[id];
  const errId = `${uid}-err`;

  return (
    <li className="flex flex-col gap-2 border-b border-rule py-3">
      <div className="flex items-center gap-4">
        <Switch checked={on} onChange={(v) => onToggle(id, v)} label={t.whatIf.ruleNames[id]} />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={on ? "" : "text-muted"}>{copy.pre}</span>
          {kind && (
            <input
              type={kind === "time" ? "time" : "text"}
              inputMode={kind === "time" ? undefined : kind === "rupees" ? "decimal" : "numeric"}
              min={kind === "time" ? "09:15" : undefined}
              max={kind === "time" ? "15:30" : undefined}
              value={value}
              aria-label={t.whatIf.ruleNames[id]}
              aria-invalid={on && invalid}
              aria-describedby={on && invalid ? errId : undefined}
              onChange={(e) => onValue(id, e.target.value)}
              className={`tx min-h-11 border-b bg-transparent px-1 text-center font-mono ${
                kind === "time" ? "w-28" : kind === "rupees" ? "w-24" : "w-14"
              } ${on && invalid ? "border-b-2 border-ink" : "border-ink"} ${on ? "" : "text-muted"}`}
            />
          )}
          {copy.post && <span className={on ? "" : "text-muted"}>{copy.post}</span>}
        </div>
      </div>
      {on && invalid && (
        <p id={errId} className="pl-[5.5rem] text-[13px] font-medium">
          {kind === "time" ? t.whatIf.invalidTime : t.whatIf.invalid}
        </p>
      )}
    </li>
  );
}

function Outcome({ result, active }: { result: WhatIfResult; active: boolean }) {
  const { t } = useI18n();
  const { actual, simulated, deltaPaise } = result;
  const sentence = !active
    ? t.whatIf.off
    : result.skipped.length === 0
      ? t.whatIf.same
      : deltaPaise >= 0
        ? t.whatIf.more(formatInr(deltaPaise))
        : t.whatIf.less(formatInr(-deltaPaise));

  return (
    <div className="flex flex-col gap-5">
      <dl className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4 border-b border-rule pb-3 sm:justify-start">
          <dt className="text-[13px] text-muted">{t.whatIf.actual}</dt>
          <dd className="text-xl">
            <Amount paise={actual.netPaise} />
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="eyebrow">{t.whatIf.withRules}</dt>
          <dd className="text-[44px] leading-none font-medium tracking-[-0.035em] sm:text-[64px]">
            <HeroAmount paise={simulated.netPaise} />
          </dd>
        </div>
      </dl>
      <p aria-live="polite" className="text-xl leading-snug">
        {sentence}
      </p>
    </div>
  );
}

function Stats({ result }: { result: WhatIfResult }) {
  const { t } = useI18n();
  const { actual, simulated } = result;
  const cell = "flex flex-col gap-1 border-b border-rule py-3";
  return (
    <dl className="grid grid-cols-1 border-t border-ink sm:grid-cols-3 sm:gap-x-6">
      <div className={cell}>
        <dt className="text-[13px] text-muted">{t.whatIf.kept}</dt>
        <dd className="font-mono text-sm">
          {simulated.trades} / {actual.trades}
        </dd>
        <dd className="text-[13px] text-muted">
          {result.skipped.length} {t.whatIf.skipped}
        </dd>
      </div>
      <div className={cell}>
        <dt className="text-[13px] text-muted">{t.whatIf.winRate}</dt>
        <dd className="font-mono text-sm">
          <span className="text-muted">{pct(actual.winRate)}</span> → {pct(simulated.winRate)}
        </dd>
      </div>
      <div className={cell}>
        <dt className="text-[13px] text-muted">{t.whatIf.drawdown}</dt>
        <dd className="flex flex-wrap gap-x-2 font-mono text-sm">
          <span className="text-muted">{formatInr(actual.maxDrawdownPaise)}</span> →{" "}
          {formatInr(simulated.maxDrawdownPaise)}
        </dd>
      </div>
    </dl>
  );
}

function SkippedTrades({ result, report }: { result: WhatIfResult; report: KundliReport }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const groups = useMemo(
    () => (open ? groupSkipped(result, report.roundTrips) : []),
    [open, result, report.roundTrips],
  );
  if (result.skipped.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`${textLink} self-start`}
      >
        {open ? t.whatIf.hideSkipped : t.whatIf.showSkipped(result.skipped.length)}{" "}
        <span aria-hidden>{open ? "↑" : "→"}</span>
      </button>
      {open && (
        <div id={panelId} className="flex flex-col gap-8">
          {groups.map((g) => (
            <section key={g.rule} aria-label={t.whatIf.ruleNames[g.rule]}>
              <h3 className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-2">
                <span className="title-row">{t.whatIf.ruleNames[g.rule]}</span>
                <span className="font-mono text-[13px] text-muted">
                  <SignedText
                    text={t.whatIf.groupTotal(g.trips.length, formatSignedInr(g.netPaise))}
                  />
                </span>
              </h3>
              <ul className="max-h-80 overflow-y-auto">
                {g.trips.map((rt) => (
                  <li
                    key={rt.id}
                    className="flex items-baseline justify-between gap-4 border-b border-rule py-2"
                  >
                    <span className="flex min-w-0 flex-col font-mono text-[13px] sm:flex-row sm:gap-3">
                      <span className="text-muted">{formatDisplayDateTime(rt.entryAt)}</span>
                      <span className="break-all">{rt.symbol}</span>
                    </span>
                    <Amount paise={rt.netPnlPaise} className="shrink-0 font-mono text-[13px]" />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export function WhatIf({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const trips = report.roundTrips;
  const suggested = useMemo(() => suggestRules(report), [report]);
  const hasSuggestions = !noRules(suggested);

  // `form` follows every keystroke; `applied` is what the replay uses (typing is debounced).
  const [form, setForm] = useState<RuleForm>(DEFAULT_FORM);
  const [applied, setApplied] = useState<RuleForm>(DEFAULT_FORM);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const applyNow = (next: RuleForm) => {
    if (timer.current) clearTimeout(timer.current);
    setForm(next);
    setApplied(next);
  };
  const onToggle = (id: RuleId, on: boolean) => applyNow({ ...form, [id]: { ...form[id], on } });
  const onValue = (id: RuleId, value: string) => {
    // Typing a value turns its rule on.
    const next = { ...form, [id]: { on: true, value } };
    setForm(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setApplied(next), DEBOUNCE_MS);
  };

  const { rules, invalid } = useMemo(() => rulesFromForm(applied), [applied]);
  const result = useMemo(() => simulate(trips, rules), [trips, rules]);
  const rows = useMemo(() => mergeEquity(result), [result]);
  const active = !noRules(rules);

  return (
    <Section id="whatif" title={t.whatIf.heading} subtitle={t.whatIf.subheading}>
      <div data-testid="whatif" className="flex flex-col gap-10">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-12 sm:gap-6">
          {/* Result first on phones, on the right from sm up. */}
          <div className="flex min-w-0 flex-col gap-6 sm:order-2 sm:col-span-7 sm:border-l sm:border-rule sm:pl-6">
            <Outcome result={result} active={active} />
            <figure className="flex flex-col gap-2">
              <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                <span className="flex items-center gap-2">
                  <span aria-hidden className="inline-block h-0.5 w-5 bg-faint" />
                  {t.whatIf.actual}
                </span>
                <span className="flex items-center gap-2">
                  <span aria-hidden className="inline-block h-0.5 w-5 bg-ink" />
                  {t.whatIf.withRules}
                </span>
              </figcaption>
              <div role="img" aria-label={t.whatIf.chartLabel} className="h-56 w-full sm:h-64">
                <WhatIfChart rows={rows} />
              </div>
            </figure>
            <Stats result={result} />
            <p className="text-[13px] text-muted">{t.whatIf.honesty}</p>
          </div>

          <div className="flex flex-col gap-3 sm:order-1 sm:col-span-5">
            <h3 className="eyebrow">{t.whatIf.rulesLabel}</h3>
            <ul className="border-t border-ink">
              {RULE_ORDER.map((id) => (
                <RuleRow
                  key={id}
                  id={id}
                  form={form}
                  invalid={invalid.includes(id)}
                  onToggle={onToggle}
                  onValue={onValue}
                />
              ))}
            </ul>
            <div className="flex flex-wrap gap-x-6">
              <button
                type="button"
                disabled={!hasSuggestions}
                onClick={() => applyNow(formFromRules(suggested, form))}
                className={`${textLink} disabled:cursor-not-allowed disabled:text-muted`}
              >
                {t.whatIf.suggested}
              </button>
              <button type="button" onClick={() => applyNow(DEFAULT_FORM)} className={textLink}>
                {t.whatIf.reset}
              </button>
            </div>
            {!hasSuggestions && <p className="text-[13px] text-muted">{t.whatIf.noSuggestions}</p>}
          </div>
        </div>

        <SkippedTrades result={result} report={report} />
      </div>
    </Section>
  );
}
