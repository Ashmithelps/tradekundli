"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n";
import { currentRef, track } from "@/lib/analytics";
import { feedbackEnabled, sendForm } from "@/lib/feedback/client";
import { createProInterestHandler, FREE_FEATURES, hasProInterest, PRO_FEATURES } from "@/lib/pro";
import { textLink } from "../ui";

export const PRO_ID = "pro";

const noopSubscribe = () => () => {};

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Opens the Pro section (if it's collapsed) and scrolls to it. False if it isn't on this page. */
export function goToPro(): boolean {
  const el = document.getElementById(PRO_ID);
  if (!el) return false;
  if (el instanceof HTMLDetailsElement) el.open = true;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  return true;
}

function Mark({ included }: { included: boolean }) {
  const { t } = useI18n();
  return included ? (
    <>
      <span aria-hidden>✓</span>
      <span className="sr-only">{t.pro.included}</span>
    </>
  ) : (
    <>
      <span aria-hidden className="text-faint">
        —
      </span>
      <span className="sr-only">{t.pro.notIncluded}</span>
    </>
  );
}

function useProInterest() {
  const { lang } = useI18n();
  // Stored interest from an earlier visit; false while pre-rendering and during hydration.
  const stored = useSyncExternalStore(
    noopSubscribe,
    () => hasProInterest(safeLocalStorage()),
    () => false,
  );
  const [clicked, setClicked] = useState(false);
  const interested = stored || clicked;
  const handler = useRef(
    createProInterestHandler({
      track,
      send: sendForm,
      sendEnabled: feedbackEnabled,
      storage: safeLocalStorage,
      now: () => new Date(),
      onSendError: (e) => {
        if (process.env.NODE_ENV !== "production") console.warn("pro_interest not sent", e);
      },
    }),
  );
  const register = () => {
    setClicked(true);
    void handler.current({ lang, ref: currentRef() });
  };
  return { interested, register };
}

function Interest({
  interested,
  onClick,
  full = false,
}: {
  interested: boolean;
  onClick: () => void;
  full?: boolean;
}) {
  const { t } = useI18n();
  if (interested)
    return (
      <p role="status" className="text-base font-medium">
        {t.pro.onList}
      </p>
    );
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tx inline-flex h-[52px] items-center justify-center rounded-full bg-ink px-5 text-base font-medium whitespace-nowrap text-paper hover:opacity-85 ${
        full ? "w-full" : ""
      }`}
    >
      {t.pro.interested}
    </button>
  );
}

function Plans() {
  const { t } = useI18n();
  const { interested, register } = useProInterest();
  const cellX = "px-2 sm:px-4";
  const proCell = `${cellX} bg-pro-tint`;
  const row = (name: string, freeIncluded: boolean, pro: boolean) => (
    <tr key={name} className="border-b border-rule">
      <th
        scope="row"
        className={`h-14 py-3 pr-2 text-left text-base ${pro ? "font-medium" : "font-normal"}`}
      >
        {name}
      </th>
      <td className={cellX}>
        <Mark included={freeIncluded} />
      </td>
      <td className={proCell}>
        <Mark included />
      </td>
    </tr>
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="eyebrow">{t.pro.eyebrow}</p>
        <h2
          id="pro-h"
          className="text-[32px] leading-[1.05] font-medium tracking-[-0.03em] sm:text-[48px]"
        >
          {t.pro.title}
        </h2>
      </div>

      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">{t.pro.tableLabel}</caption>
        <colgroup>
          <col />
          <col className="w-16 sm:w-[180px]" />
          <col className="w-24 sm:w-[220px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-ink">
            <th scope="col" className="pr-2 text-left">
              <span className="sr-only">{t.pro.featureCol}</span>
            </th>
            <th scope="col" className={`${cellX} py-3 text-left align-bottom`}>
              <span className="block text-base font-semibold sm:text-[22px]">{t.pro.free}</span>
              <span className="block font-mono text-[11px] font-normal text-muted sm:text-sm">
                {t.pro.freeSub}
              </span>
            </th>
            <th scope="col" className={`${cellX} bg-ink py-3 text-left align-bottom text-paper`}>
              <span className="block text-base font-semibold sm:text-[22px]">{t.pro.pro}</span>
              <span className="block font-mono text-[11px] font-normal text-on-ink-muted sm:text-sm">
                {t.pro.proSub}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {FREE_FEATURES.map((f) => row(t.pro.features[f], true, false))}
          {PRO_FEATURES.map((f) => row(t.pro.features[f], false, true))}
        </tbody>
        <tfoot>
          <tr>
            <td className="py-4 pr-2 align-middle text-sm text-muted">{t.pro.footnote}</td>
            <td className={`${cellX} py-4 align-middle text-[13px] sm:text-sm`}>{t.pro.usingIt}</td>
            <td className={`${proCell} py-4 align-middle`}>
              <div className="hidden sm:block">
                <Interest interested={interested} onClick={register} />
              </div>
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Phones: the button sits under the table, full width. */}
      <div className="sm:hidden">
        <Interest interested={interested} onClick={register} full />
      </div>

      <p className="max-w-2xl text-[13px] text-muted">{t.pro.note}</p>
    </div>
  );
}

/**
 * "Free today. Pro soon." Interest test only: no price, no payment, no login. As the last report
 * section it is always open; on the upload page it is collapsed to one line.
 */
export function ProSection({ collapsible = false }: { collapsible?: boolean }) {
  const { t } = useI18n();

  // Arriving on "/#pro" (e.g. the header link from another page) opens the collapsed version.
  useEffect(() => {
    if (collapsible && window.location.hash === `#${PRO_ID}`) goToPro();
  }, [collapsible]);

  if (!collapsible)
    return (
      <section
        id={PRO_ID}
        aria-labelledby="pro-h"
        className="scroll-mt-6 border-t border-rule py-12 sm:py-16"
      >
        <Plans />
      </section>
    );
  return (
    <details id={PRO_ID} className="group scroll-mt-6">
      <summary className={`${textLink} cursor-pointer list-none`}>
        {t.pro.collapsed}{" "}
        <span aria-hidden className="group-open:hidden">
          →
        </span>
        <span aria-hidden className="hidden group-open:inline">
          ↓
        </span>
      </summary>
      <div className="pt-6">
        <Plans />
      </div>
    </details>
  );
}
