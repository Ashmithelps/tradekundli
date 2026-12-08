// Beta feedback and "send me updates" payloads. These go to a form backend (Formspree), NOT
// analytics, and never contain trade data: no amounts, symbols, prices, dates or trade ids.
// Feedback carries only the rating, the user's own optional text and the leak ids shown.
// Update sign-ups carry only the contact + consent, in a separate request with no report data.
import { LEAK_IDS, type LeakId } from "../card";

export const FEEDBACK_TEXT_MAX = 500;
export const RATINGS = ["yes", "partly", "wrong"] as const;
export type Rating = (typeof RATINGS)[number];

export const FEATURE_CHIPS = [
  "auto_sync",
  "monthly_comparison",
  "tax_report",
  "whatsapp_alerts",
  "other_brokers",
] as const;
export type FeatureChip = (typeof FEATURE_CHIPS)[number];

export type FormMeta = { lang: "hi" | "en"; ref: string };

export type FeedbackPayload = {
  form: "feedback";
  rating: Rating;
  text: string;
  leaks: LeakId[];
} & FormMeta;

export type UpdatesPayload = {
  form: "updates";
  channel: "email" | "whatsapp";
  contact: string;
  consent: true;
} & FormMeta;

export function buildFeedbackPayload(
  rating: Rating,
  text: string,
  leakIdsShown: readonly string[],
  meta: FormMeta,
): FeedbackPayload {
  const leaks = [...new Set(leakIdsShown)].filter((id): id is LeakId =>
    (LEAK_IDS as readonly string[]).includes(id),
  );
  return {
    form: "feedback",
    rating,
    text: text.trim().slice(0, FEEDBACK_TEXT_MAX),
    leaks,
    lang: meta.lang,
    ref: meta.ref,
  };
}

/** Email, or an Indian WhatsApp number (10 digits starting 6-9, optional +91/91/0), normalised. */
export function parseContact(
  raw: string,
): { channel: "email" | "whatsapp"; contact: string } | null {
  const v = raw.trim();
  if (/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(v))
    return { channel: "email", contact: v.toLowerCase() };
  const digits = v.replace(/[\s()-]/g, "");
  const m = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(digits);
  if (m) return { channel: "whatsapp", contact: `+91${m[1]}` };
  return null;
}

/** null unless consent is given AND the contact is valid. */
export function buildUpdatesPayload(
  raw: string,
  consent: boolean,
  meta: FormMeta,
): UpdatesPayload | null {
  if (!consent) return null;
  const c = parseContact(raw);
  if (!c) return null;
  return { form: "updates", ...c, consent: true, lang: meta.lang, ref: meta.ref };
}
