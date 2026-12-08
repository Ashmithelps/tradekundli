"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useI18n } from "@/i18n";

export function UploadZone({ onFile }: { onFile: (file: File) => void }) {
  const { t } = useI18n();
  const [dragging, setDragging] = useState(false);
  const inputId = useId();

  return (
    <div className="flex flex-col gap-4">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f) onFile(f);
        }}
        className={`tx flex cursor-pointer flex-col gap-3 border border-ink px-6 py-12 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink sm:px-12 sm:py-20 ${
          dragging ? "bg-ink text-paper" : "hover:bg-track"
        }`}
      >
        <span className="title-sub">{dragging ? t.upload.dragging : t.upload.title}</span>
        <span className={dragging ? "" : "text-muted"}>
          {t.upload.drop} {t.upload.or}{" "}
          <span className="font-medium underline underline-offset-4">{t.upload.choose}</span>
        </span>
        <span className={`font-mono text-xs ${dragging ? "" : "text-muted"}`}>
          {t.upload.limits}
        </span>
        <input
          id={inputId}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
      </label>

      <p className="text-[13px] text-muted">
        {t.upload.privacy} {t.upload.howTo}{" "}
        <Link
          href="/how-to-download"
          className="tx font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink"
        >
          {t.landing.howToLink}
        </Link>
      </p>
    </div>
  );
}
