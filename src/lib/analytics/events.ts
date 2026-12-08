// The ONLY analytics events TradeKundli sends. Props are short codes, never amounts, symbols,
// prices, quantities, dates or trade ids. Adding an event means updating the privacy page too.
import type { CardSize } from "../card";
import type { FeatureChip, Rating } from "../feedback";
import type { PipelineProblem } from "../pipeline";

export type TripBucket = "0" | "1-9" | "10-50" | "51-200" | "201-1000" | "1000+";

export type AnalyticsEvent =
  /** A page was opened (the "visit" step of the funnel). */
  | { name: "pageview"; props: Record<string, never> }
  | { name: "upload_started"; props: { source: "file" | "demo" } }
  | { name: "upload_failed"; props: { reason: PipelineProblem } }
  | { name: "report_viewed"; props: { trips: TripBucket } }
  | { name: "card_generated"; props: { size: CardSize; amounts: "hidden" | "shown" } }
  | { name: "card_shared"; props: Record<string, never> }
  | { name: "language_toggled"; props: { to: "hi" | "en" } }
  /** The rating only; the text goes to the form backend, never to analytics. */
  | { name: "feedback_submitted"; props: { rating: Rating } }
  | { name: "feature_requested"; props: { feature: FeatureChip } }
  /** Channel only; the contact itself goes to the form backend, never to analytics. */
  | { name: "updates_signup"; props: { channel: "email" | "whatsapp" } }
  /** "Main interested hoon" on the Pro plans table: UI language only. */
  | { name: "pro_interest"; props: { lang: "hi" | "en" } };

export const EVENT_NAMES = [
  "pageview",
  "upload_started",
  "upload_failed",
  "report_viewed",
  "card_generated",
  "card_shared",
  "language_toggled",
  "feedback_submitted",
  "feature_requested",
  "updates_signup",
  "pro_interest",
] as const satisfies readonly AnalyticsEvent["name"][];

/** Round-trip count as a coarse bucket, so the exact number is never sent. */
export function tripBucket(n: number): TripBucket {
  if (n <= 0) return "0";
  if (n < 10) return "1-9";
  if (n <= 50) return "10-50";
  if (n <= 200) return "51-200";
  if (n <= 1000) return "201-1000";
  return "1000+";
}

/** Short lowercase code; anything else is dropped (defence in depth on top of the types). */
const SAFE_VALUE = /^[a-z0-9_+-]{1,32}$/;

export type EventPayload = {
  name: string;
  domain: string;
  url: string;
  props: Record<string, string>;
};

/**
 * Plausible Events API body. `pageUrl` is reduced to origin + path (no query or hash).
 * `ref` (the acquisition channel, see ref.ts) is attached to every event.
 * Returns null for an unknown event name.
 */
export function buildPayload(
  event: AnalyticsEvent,
  domain: string,
  pageUrl: string,
  ref?: string,
): EventPayload | null {
  if (!(EVENT_NAMES as readonly string[]).includes(event.name)) return null;
  let url: string;
  try {
    const u = new URL(pageUrl);
    url = `${u.origin}${u.pathname}`;
  } catch {
    return null;
  }
  const props: Record<string, string> = {};
  const all: Record<string, unknown> = { ...event.props, ...(ref ? { ref } : {}) };
  for (const [k, v] of Object.entries(all))
    if (typeof v === "string" && SAFE_VALUE.test(v) && /^[a-z_]{1,24}$/.test(k)) props[k] = v;
  return { name: event.name, domain, url, props };
}
