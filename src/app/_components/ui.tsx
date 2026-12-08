import type { ReactNode } from "react";
import { formatInr, formatSignedInr } from "@/lib/money";

/** Signed rupee amount. Colour is backed by an explicit +/− sign, never colour alone. */
export function Amount({
  paise,
  className = "",
  signed = true,
}: {
  paise: number;
  className?: string;
  signed?: boolean;
}) {
  const tone = !signed || paise === 0 ? "" : paise > 0 ? "text-profit" : "text-loss";
  return (
    <span className={`tabular-nums ${tone} ${className}`}>
      {signed ? formatSignedInr(paise) : formatInr(paise)}
    </span>
  );
}

/** "+₹1,23,456.78" -> ["+₹1,23,456", ".78"], so the decimals can be set quieter. */
export function splitDecimals(formatted: string): [string, string] {
  const i = formatted.lastIndexOf(".");
  return i < 0 ? [formatted, ""] : [formatted.slice(0, i), formatted.slice(i)];
}

/** A report section: separated from the one above by a hairline, never a card. */
export function Section({
  id,
  title,
  subtitle,
  children,
  className = "",
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className={`flex flex-col gap-6 border-t border-rule py-12 sm:py-16 ${className}`}
    >
      <div className="flex flex-col gap-2">
        <h2 id={`${id}-h`} className="title-section">
          {title}
        </h2>
        {subtitle && <p className="max-w-2xl text-muted">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

/** Pill buttons, 44px tall. */
const PILL =
  "tx inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
export const btn = {
  quiet: `${PILL} border border-rule text-ink hover:border-ink`,
  outline: `${PILL} border border-ink text-ink hover:bg-ink hover:text-paper`,
  solid: `${PILL} border border-ink bg-ink text-paper hover:opacity-85`,
};

/** Underlined text link/button with a 44px touch target. */
export const textLink =
  "tx inline-flex min-h-11 items-center gap-1 font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink";
