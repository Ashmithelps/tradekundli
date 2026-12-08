"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n";
import { track } from "@/lib/analytics";
import { buildCardData, CARD_SIZES, cardFileName, type CardSize } from "@/lib/card";
import type { KundliReport } from "@/lib/report";
import { SITE_URL } from "@/lib/site";
import { btn, Section } from "../ui";
import { copyText, downloadBlob, renderPng, shareOrDownload } from "./capture";
import { KundliCard } from "./KundliCard";

const PREVIEW_WIDTH = 280;
type Status = "idle" | "working" | "failed" | "copied" | "copyFailed";

export function ShareCard({ report }: { report: KundliReport }) {
  const { t, lang } = useI18n();
  const [hideAmounts, setHideAmounts] = useState(true);
  const [size, setSize] = useState<CardSize>("portrait");
  const [status, setStatus] = useState<Status>("idle");
  const captureRef = useRef<HTMLDivElement>(null);
  const cache = useRef<{ key: string; blob: Blob } | null>(null);
  const switchId = useId();

  const data = useMemo(() => buildCardData(report, { hideAmounts }), [report, hideAmounts]);
  const { width, height } = CARD_SIZES[size];
  const key = `${lang}|${size}|${hideAmounts}`;
  const fileName = cardFileName(data.period, size);
  const scale = PREVIEW_WIDTH / width;

  // Pre-render the PNG after settings settle, so "Share" can open the share sheet straight away
  // (some browsers drop the user gesture if the share call waits on slow work).
  useEffect(() => {
    let alive = true;
    const id = setTimeout(() => {
      const node = captureRef.current;
      if (!node) return;
      renderPng(node, width, height)
        .then((blob) => {
          if (alive) cache.current = { key, blob };
        })
        .catch(() => {});
    }, 400);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [key, width, height]);

  const getBlob = async () => {
    if (cache.current?.key === key) return cache.current.blob;
    const node = captureRef.current;
    if (!node) throw new Error("card not mounted");
    const blob = await renderPng(node, width, height);
    cache.current = { key, blob };
    return blob;
  };

  const run = async (action: "download" | "share") => {
    setStatus("working");
    try {
      const blob = await getBlob();
      track({
        name: "card_generated",
        props: { size, amounts: hideAmounts ? "hidden" : "shown" },
      });
      if (action === "download") downloadBlob(blob, fileName);
      else {
        const outcome = await shareOrDownload(blob, fileName, {
          title: t.card.shareTitle,
          text: `${t.card.shareText} ${SITE_URL}`,
        });
        if (outcome === "shared") track({ name: "card_shared", props: {} });
      }
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };

  const copy = async () => setStatus((await copyText(SITE_URL)) ? "copied" : "copyFailed");

  const statusText =
    status === "working"
      ? t.card.working
      : status === "failed"
        ? t.card.failed
        : status === "copied"
          ? t.card.copied
          : status === "copyFailed"
            ? `${t.card.copyFailed}${SITE_URL}`
            : "";

  return (
    <Section id="share" title={t.card.heading} subtitle={t.card.subheading}>
      <div
        data-testid="share-card"
        className="grid grid-cols-1 gap-8 border-t border-ink pt-8 sm:grid-cols-12 sm:gap-6"
      >
        <div className="sm:col-span-4">
          <div
            role="img"
            aria-label={t.card.preview}
            className="mx-auto overflow-hidden border border-rule sm:mx-0"
            style={{ width: width * scale, height: height * scale }}
          >
            <div aria-hidden style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <KundliCard data={data} size={size} t={t} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-8 sm:col-span-8">
          <div className="flex items-start justify-between gap-6 border-b border-rule pb-6">
            <div>
              <label htmlFor={switchId} className="title-row cursor-pointer">
                {t.card.hideAmounts}
              </label>
              <p className="mt-1 text-muted">{t.card.hideAmountsHint}</p>
            </div>
            <button
              id={switchId}
              type="button"
              role="switch"
              aria-checked={hideAmounts}
              onClick={() => setHideAmounts((v) => !v)}
              className={`tx relative mt-1 inline-flex h-11 w-[4.5rem] shrink-0 items-center rounded-full border border-ink ${
                hideAmounts ? "bg-ink" : "bg-paper"
              }`}
            >
              <span
                aria-hidden
                className={`absolute h-7 w-7 rounded-full ${
                  hideAmounts ? "right-2 bg-paper" : "left-2 bg-ink"
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col gap-3 border-b border-rule pb-6">
            <p id={`${switchId}-size`} className="eyebrow">
              {t.card.size}
            </p>
            <div role="group" aria-labelledby={`${switchId}-size`} className="flex flex-wrap gap-2">
              {(["portrait", "story"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={size === s}
                  onClick={() => setSize(s)}
                  className={size === s ? btn.solid : btn.quiet}
                >
                  {t.card.sizes[s]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={status === "working"}
              onClick={() => run("share")}
              className={btn.solid}
            >
              {t.card.share}
            </button>
            <button
              type="button"
              disabled={status === "working"}
              onClick={() => run("download")}
              className={btn.outline}
            >
              {t.card.download}
            </button>
            <button type="button" onClick={copy} className={btn.quiet}>
              {t.card.copyLink}
            </button>
          </div>

          <p role="status" aria-live="polite" className="min-h-6 text-muted">
            {statusText}
          </p>
        </div>
      </div>

      {/* Full-size copy used for the PNG, kept off-screen. Captured at pixel ratio 1. */}
      <div aria-hidden style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
        <KundliCard ref={captureRef} data={data} size={size} t={t} />
      </div>
    </Section>
  );
}
