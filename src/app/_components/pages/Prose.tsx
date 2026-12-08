"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n";
import { Shell } from "../Shell";
import { textLink } from "../ui";

/** Layout for the text pages: title, body, back link. */
export function Prose({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <Shell>
      <article className="flex max-w-3xl flex-col gap-10 py-12 sm:py-16">
        <h1 className="text-[40px] leading-[1.02] font-medium tracking-[-0.03em] sm:text-[64px]">
          {title}
        </h1>
        {children}
        <Link href="/" className={`${textLink} self-start`}>
          <span aria-hidden>←</span> {t.nav.back}
        </Link>
      </article>
    </Shell>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="title-sub border-t border-rule pt-8">{children}</h2>;
}
