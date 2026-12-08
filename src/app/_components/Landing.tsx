"use client";

import { useI18n } from "@/i18n";
import { DEMO_PREVIEW_PATH } from "@/lib/demo";
import { ProSection } from "./pro/ProSection";
import { textLink } from "./ui";
import { UploadZone } from "./UploadZone";

export function Landing({ onFile, onDemo }: { onFile: (f: File) => void; onDemo: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-5 py-12 sm:py-20">
        <h1 className="max-w-4xl text-[44px] leading-[0.98] font-medium tracking-[-0.035em] sm:text-[80px]">
          {t.landing.headline}
        </h1>
        <p className="max-w-xl text-xl text-muted">{t.landing.subline}</p>
      </div>

      <div className="grid grid-cols-1 gap-10 sm:grid-cols-12 sm:gap-6">
        <div className="flex flex-col gap-4 sm:col-span-8">
          <UploadZone onFile={onFile} />
          <p className="text-muted">
            {t.landing.demoHint}{" "}
            <button type="button" onClick={onDemo} className={textLink}>
              {t.landing.demo} <span aria-hidden>→</span>
            </button>
          </p>
          <ProSection collapsible />
        </div>

        <aside className="flex flex-col gap-4 sm:col-span-4 sm:border-l sm:border-rule sm:pl-6">
          <h2 className="eyebrow">{t.landing.previewTitle}</h2>
          {/* Static image made from the synthetic demo tradebook (pnpm cards). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={DEMO_PREVIEW_PATH}
            alt={t.landing.previewAlt}
            width={540}
            height={675}
            loading="lazy"
            decoding="async"
            className="h-auto w-full max-w-72 border border-rule"
          />
        </aside>
      </div>

      <section aria-label={t.landing.stepsLabel} className="mt-16 border-t border-ink">
        <ol className="grid grid-cols-1 sm:grid-cols-3 sm:gap-6">
          {t.landing.steps.map((s, i) => (
            <li
              key={s.title}
              className="flex gap-4 border-b border-rule py-5 sm:flex-col sm:gap-2 sm:border-b-0"
            >
              <span aria-hidden className="font-mono text-sm text-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>
                <span className="title-row block">{s.title}</span>
                <span className="mt-1 block text-muted">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
