"use client";

import Link from "next/link";
import { useI18n } from "@/i18n";
import { track } from "@/lib/analytics";
import { goToPro } from "./pro/ProSection";
import { btn, textLink } from "./ui";

/** File details shown under the wordmark once a report is open. */
export type FileInfo = { fileName: string; period: string | null; trips: number };

export function Header({
  file,
  onReset,
  onShare,
}: {
  file?: FileInfo;
  onReset?: () => void;
  onShare?: () => void;
}) {
  const { t, lang, setLang } = useI18n();
  const other = lang === "hi" ? "en" : "hi";
  return (
    <header className="flex flex-col gap-4 border-b border-ink py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <Link
          href="/"
          className="tx self-start text-[18px] font-semibold tracking-tight hover:opacity-70"
        >
          {t.meta.appName}
        </Link>
        {file && (
          <p className="flex min-w-0 flex-wrap gap-x-3 font-mono text-xs text-muted">
            <span className="max-w-full truncate">{file.fileName}</span>
            {file.period && <span>{file.period}</span>}
            <span>{t.header.trips(file.trips)}</span>
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/#pro"
          onClick={(e) => {
            if (goToPro()) e.preventDefault();
          }}
          className={`${textLink} px-2`}
        >
          {t.pro.headerLink}
        </Link>
        <button
          type="button"
          title={t.header.switchTo}
          onClick={() => {
            setLang(other);
            track({ name: "language_toggled", props: { to: other } });
          }}
          className={btn.quiet}
        >
          {t.lang[other]}
        </button>
        {onReset && (
          <button type="button" onClick={onReset} className={btn.outline}>
            {t.header.newFile}
          </button>
        )}
        {onShare && (
          <button type="button" onClick={onShare} className={btn.solid}>
            {t.header.shareCard}
          </button>
        )}
      </div>
    </header>
  );
}
