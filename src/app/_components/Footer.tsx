"use client";

import Link from "next/link";
import { useI18n } from "@/i18n";

export function Footer() {
  const { t } = useI18n();
  const links = [
    { href: "/how-to-download", label: t.nav.howTo },
    { href: "/privacy", label: t.nav.privacy },
    { href: "/disclaimer", label: t.nav.disclaimer },
  ];
  return (
    <footer className="mt-16 flex flex-col gap-4 border-t border-ink py-8 text-[13px] text-muted sm:flex-row sm:items-start sm:justify-between">
      <p className="max-w-md">{t.footer.disclaimer}</p>
      <nav aria-label={t.nav.main}>
        <ul className="flex flex-wrap gap-x-6">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="tx inline-flex min-h-11 items-center underline decoration-rule underline-offset-4 hover:text-ink hover:decoration-ink"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
