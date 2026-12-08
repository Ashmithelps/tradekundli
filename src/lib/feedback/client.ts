// POSTs a feedback or update sign-up to the form backend. Feature is off (UI hidden) unless
// NEXT_PUBLIC_FEEDBACK_ENDPOINT is set at build time, e.g. https://formspree.io/f/xxxxxxx
import type { ProInterestPayload } from "../pro";
import type { FeedbackPayload, UpdatesPayload } from "./index";

export const FEEDBACK_ENDPOINT = (process.env.NEXT_PUBLIC_FEEDBACK_ENDPOINT ?? "").trim();
export const feedbackEnabled = /^https:\/\//.test(FEEDBACK_ENDPOINT);

export async function sendForm(
  payload: FeedbackPayload | UpdatesPayload | ProInterestPayload,
): Promise<boolean> {
  if (!feedbackEnabled) return false;
  try {
    const res = await fetch(FEEDBACK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    return res.ok;
  } catch {
    return false;
  }
}
