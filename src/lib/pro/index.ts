// "Free today. Pro soon.": an interest test only. No price, no payment, no login. The interest
// click sends one analytics event and one tiny form POST, and neither ever carries trade data:
// only the acquisition ref, the UI language and a timestamp.
import type { AnalyticsEvent } from "../analytics";
import type { FormMeta } from "../feedback";

export const PRO_INTEREST_KEY = "tk_pro_interest";

/** Everything that is free today stays free when Pro launches. */
export const FREE_FEATURES = ["leak_report", "what_if", "meters", "share_card"] as const;
/** Planned for Pro. None of these exist yet; nothing free moves here. */
export const PRO_FEATURES = [
  "rule_tracker",
  "history",
  "loss_alerts",
  "weekly_review",
  "multi_account",
  "pdf_export",
] as const;
export type FreeFeature = (typeof FREE_FEATURES)[number];
export type ProFeature = (typeof PRO_FEATURES)[number];

export type ProInterestPayload = { type: "pro_interest"; ts: string } & FormMeta;

/** Exactly { type, ref, lang, ts }. */
export function buildProInterestPayload(meta: FormMeta, now: Date): ProInterestPayload {
  return { type: "pro_interest", ref: meta.ref, lang: meta.lang, ts: now.toISOString() };
}

/** Has this browser already said "interested"? Storage can be missing or throw. */
export function hasProInterest(storage: Pick<Storage, "getItem"> | null): boolean {
  try {
    return storage?.getItem(PRO_INTEREST_KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberProInterest(storage: Pick<Storage, "setItem"> | null): void {
  try {
    storage?.setItem(PRO_INTEREST_KEY, "1");
  } catch {
    // private mode / blocked storage: the ✓ still shows for this visit
  }
}

export type ProInterestDeps = {
  track: (event: AnalyticsEvent) => void;
  /** POST to the form backend; resolves false (or rejects) on failure */
  send: (payload: ProInterestPayload) => Promise<boolean>;
  /** false when NEXT_PUBLIC_FEEDBACK_ENDPOINT is not set: no POST at all */
  sendEnabled: boolean;
  storage: () => Pick<Storage, "setItem"> | null;
  now: () => Date;
  /** Called when the POST fails (the UI logs it in development only) */
  onSendError?: (reason: unknown) => void;
};

/**
 * One-shot click handler. The first call remembers the interest and sends one event and (if
 * enabled) one POST; every later call, including a double-click, does nothing. Never throws.
 */
export function createProInterestHandler(deps: ProInterestDeps) {
  let fired = false;
  return async function onInterest(meta: FormMeta): Promise<void> {
    if (fired) return;
    fired = true;
    rememberProInterest(deps.storage());
    deps.track({ name: "pro_interest", props: { lang: meta.lang } });
    if (!deps.sendEnabled) return;
    try {
      const ok = await deps.send(buildProInterestPayload(meta, deps.now()));
      if (!ok) deps.onSendError?.("not ok");
    } catch (e) {
      deps.onSendError?.(e);
    }
  };
}
