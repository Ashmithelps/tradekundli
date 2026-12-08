// Sends one analytics event to Plausible's Events API. No script, no cookies, no autocapture,
// no session recording, no person profiles. A no-op unless NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set
// at build time. Never throws, never blocks the UI.
import { buildPayload, type AnalyticsEvent } from "./events";
import { resolveRef } from "./ref";

const DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? "";
export const ANALYTICS_HOST = (process.env.NEXT_PUBLIC_PLAUSIBLE_HOST || "https://plausible.io")
  .trim()
  .replace(/\/$/, "");
export const analyticsEnabled = DOMAIN.trim() !== "";

let storage: Storage | null = null;

/** The visitor's acquisition channel for this tab session ("none" if unknown). */
export function currentRef(): string {
  if (typeof window === "undefined") return "none";
  try {
    storage ??= window.sessionStorage;
  } catch {
    storage = null;
  }
  return resolveRef(window.location.href, storage);
}

export function track(event: AnalyticsEvent): void {
  if (!analyticsEnabled || typeof window === "undefined") return;
  const payload = buildPayload(event, DOMAIN, window.location.href, currentRef());
  if (!payload) return;
  try {
    void fetch(`${ANALYTICS_HOST}/api/event`, {
      method: "POST",
      // text/plain keeps it a "simple" request (no CORS preflight), like Plausible's own script.
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }).catch(() => {});
  } catch {
    // analytics must never break the app
  }
}
