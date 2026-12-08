import type { ReactNode } from "react";
import { formatInr, formatSignedInr, moneyTone, type MoneyTone } from "@/lib/money";

/** Text colour per money tone. Colour is only ever used for the sign of money. */
export const TONE_TEXT: Record<MoneyTone, string> = {
  profit: "text-profit",
  loss: "text-loss",
  neutral: "text-ink",
};
/** Lighter tint of the same tone, for hero decimals (24px+ text only). */
export const TONE_SOFT: Record<MoneyTone, string> = {
  profit: "text-profit-soft",
  loss: "text-loss-soft",
  neutral: "text-faint",
};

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
  const tone = signed ? TONE_TEXT[moneyTone(paise)] : "";
  return (
    <span className={`tabular-nums ${tone} ${className}`}>
      {signed ? formatSignedInr(paise) : formatInr(paise)}
    </span>
  );
}

/** Big signed amount: whole rupees in the tone, decimals in the lighter tint of the same tone. */
export function HeroAmount({ paise, className = "" }: { paise: number; className?: string }) {
  const tone = moneyTone(paise);
  const [whole, decimals] = splitDecimals(formatSignedInr(paise));
  return (
    <span className={`${TONE_TEXT[tone]} ${className}`}>
      {whole}
      <span className={TONE_SOFT[tone]}>{decimals}</span>
    </span>
  );
}

const SIGNED_RUPEES = /([+−-]₹[\d,]+(?:\.\d{2})?)/;

/** Plain text in which every signed rupee amount ("+₹6,524.58", "−₹120") gets its money tone. */
export function SignedText({ text }: { text: string }) {
  return (
    <>
      {text.split(SIGNED_RUPEES).map((part, i) =>
        SIGNED_RUPEES.test(part) ? (
          <span key={i} className={TONE_TEXT[part.startsWith("+") ? "profit" : "loss"]}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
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
  aside,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  /** Shown next to the title (e.g. a level word) */
  aside?: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className={`flex flex-col gap-6 border-t border-rule py-12 sm:py-16 ${className}`}
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 id={`${id}-h`} className="title-section">
            {title}
          </h2>
          {aside}
        </div>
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

/** On/off switch, 44px tall, for settings that apply straight away. */
export function Switch({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`tx relative inline-flex h-11 w-[4.5rem] shrink-0 items-center rounded-full border border-ink ${
        checked ? "bg-ink" : "bg-paper"
      }`}
    >
      <span
        aria-hidden
        className={`absolute h-7 w-7 rounded-full ${checked ? "right-2 bg-paper" : "left-2 bg-ink"}`}
      />
    </button>
  );
}
