"use client";

import { useId, useState, type FormEvent } from "react";
import { useI18n } from "@/i18n";
import { currentRef, track } from "@/lib/analytics";
import {
  buildFeedbackPayload,
  buildUpdatesPayload,
  FEATURE_CHIPS,
  FEEDBACK_TEXT_MAX,
  parseContact,
  RATINGS,
  type FeatureChip,
  type Rating,
} from "@/lib/feedback";
import { feedbackEnabled, sendForm } from "@/lib/feedback/client";
import type { KundliReport } from "@/lib/report";
import { btn, Section } from "../ui";

type SendState = "idle" | "sending" | "sent" | "failed";

const chip = (on: boolean) => (on ? btn.solid : btn.quiet);
const primary = `${btn.solid} self-start`;
const field =
  "tx min-h-11 border border-rule bg-paper px-3 py-2 text-ink placeholder:text-muted hover:border-ink focus:border-ink";
/** One block of the beta section: hairline on top, no card. */
function Block({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`border-t border-ink pt-6 ${className}`}>{children}</div>;
}

function FeedbackForm({ leakIds }: { leakIds: string[] }) {
  const { t, lang } = useI18n();
  const [rating, setRating] = useState<Rating | null>(null);
  const [text, setText] = useState("");
  const [state, setState] = useState<SendState>("idle");
  const textId = useId();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating || state === "sending") return;
    setState("sending");
    const payload = buildFeedbackPayload(rating, text, leakIds, { lang, ref: currentRef() });
    const ok = await sendForm(payload);
    if (ok) track({ name: "feedback_submitted", props: { rating } });
    setState(ok ? "sent" : "failed");
  };

  if (state === "sent")
    return (
      <p role="status" className="font-medium text-profit">
        {t.beta.thanks}
      </p>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" aria-label={t.beta.feedbackTitle}>
      <fieldset className="flex flex-col gap-3">
        <legend className="title-row mb-3">{t.beta.feedbackTitle}</legend>
        <div className="flex flex-wrap gap-2">
          {RATINGS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rating === r}
              onClick={() => setRating(r)}
              className={chip(rating === r)}
            >
              {t.beta.ratings[r]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={textId} className="font-medium">
          {t.beta.textLabel}
        </label>
        <textarea
          id={textId}
          value={text}
          maxLength={FEEDBACK_TEXT_MAX}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          aria-describedby={`${textId}-hint`}
          className={field}
        />
        <p id={`${textId}-hint`} className="flex justify-between gap-3 text-[13px] text-muted">
          <span>{t.beta.textHint}</span>
          <span className="shrink-0 tabular-nums">
            {t.beta.charsLeft(FEEDBACK_TEXT_MAX - text.length)}
          </span>
        </p>
      </div>
      <button type="submit" disabled={!rating || state === "sending"} className={primary}>
        {state === "sending" ? t.beta.sending : t.beta.send}
      </button>
      {state === "failed" && (
        <p role="alert" className="text-sm text-loss">
          {t.beta.failed}
        </p>
      )}
    </form>
  );
}

function FeatureChips() {
  const { t } = useI18n();
  const [picked, setPicked] = useState<Set<FeatureChip>>(new Set());
  const tap = (f: FeatureChip) => {
    if (picked.has(f)) return; // counted once per visit
    setPicked(new Set(picked).add(f));
    track({ name: "feature_requested", props: { feature: f } });
  };
  return (
    <div className="flex flex-col gap-3">
      <h3 className="title-row">{t.beta.featuresTitle}</h3>
      <p className="text-muted">{t.beta.featuresHint}</p>
      <div className="flex flex-wrap gap-2">
        {FEATURE_CHIPS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={picked.has(f)}
            onClick={() => tap(f)}
            className={chip(picked.has(f))}
          >
            {t.beta.features[f]}
          </button>
        ))}
      </div>
      <p role="status" className="min-h-6 text-profit">
        {picked.size > 0 ? t.beta.featureNoted : ""}
      </p>
    </div>
  );
}

function UpdatesForm() {
  const { t, lang } = useI18n();
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<SendState>("idle");
  const id = useId();
  const valid = parseContact(contact) !== null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const payload = buildUpdatesPayload(contact, consent, { lang, ref: currentRef() });
    if (!payload || state === "sending") return;
    setState("sending");
    const ok = await sendForm(payload);
    if (ok) track({ name: "updates_signup", props: { channel: payload.channel } });
    setState(ok ? "sent" : "failed");
  };

  if (state === "sent")
    return (
      <p role="status" className="font-medium text-profit">
        {t.beta.subscribed}
      </p>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" aria-label={t.beta.updatesTitle}>
      <h3 className="title-row">{t.beta.updatesTitle}</h3>
      <p className="text-muted">{t.beta.updatesHint}</p>
      <label htmlFor={`${id}-c`} className="font-medium">
        {t.beta.contactLabel}
      </label>
      <input
        id={`${id}-c`}
        type="text"
        inputMode="email"
        autoComplete="email"
        value={contact}
        placeholder={t.beta.contactPlaceholder}
        onChange={(e) => setContact(e.target.value)}
        onBlur={() => setTouched(true)}
        aria-invalid={touched && !valid}
        aria-describedby={touched && !valid ? `${id}-err` : undefined}
        className={`${field} max-w-md`}
      />
      {touched && !valid && contact !== "" && (
        <p id={`${id}-err`} className="text-sm text-loss">
          {t.beta.contactInvalid}
        </p>
      )}
      <label className="flex min-h-11 items-start gap-3 text-muted">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-[var(--ink)]"
        />
        <span>{t.beta.consent}</span>
      </label>
      <button
        type="submit"
        disabled={!consent || !valid || state === "sending"}
        className={primary}
      >
        {state === "sending" ? t.beta.sending : t.beta.subscribe}
      </button>
      {state === "failed" && (
        <p role="alert" className="text-sm text-loss">
          {t.beta.failed}
        </p>
      )}
    </form>
  );
}

/** Optional beta feedback under the report. Never sends trade data (see src/lib/feedback). */
export function BetaFeedback({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const leakIds = report.hasEnoughTripsForLeaks ? report.leaks.map((l) => l.id) : [];
  return (
    <Section id="beta" title={t.beta.heading} subtitle={t.beta.privacyNote}>
      <div data-testid="beta" className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2">
        {feedbackEnabled && (
          <Block>
            <FeedbackForm leakIds={leakIds} />
          </Block>
        )}
        <Block>
          <FeatureChips />
        </Block>
        {feedbackEnabled && (
          <Block className="sm:col-span-2">
            <UpdatesForm />
          </Block>
        )}
      </div>
    </Section>
  );
}
