import { describe, expect, it, vi } from "vitest";
import { buildPayload, type AnalyticsEvent } from "../analytics";
import {
  buildProInterestPayload,
  createProInterestHandler,
  FREE_FEATURES,
  hasProInterest,
  PRO_FEATURES,
  PRO_INTEREST_KEY,
  type ProInterestPayload,
} from ".";

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

function setup(over: { sendEnabled?: boolean; send?: () => Promise<boolean> } = {}) {
  const events: AnalyticsEvent[] = [];
  const posts: ProInterestPayload[] = [];
  const storage = memoryStorage();
  const onSendError = vi.fn();
  const handler = createProInterestHandler({
    track: (e) => events.push(e),
    send: async (p) => {
      posts.push(p);
      return over.send ? over.send() : true;
    },
    sendEnabled: over.sendEnabled ?? true,
    storage: () => storage,
    now: () => new Date("2026-12-08T10:00:00.000Z"),
    onSendError,
  });
  return { events, posts, storage, handler, onSendError };
}

describe("pro interest", () => {
  it("sends exactly one event and one POST with only the allowed fields", async () => {
    const { events, posts, storage, handler } = setup();
    await handler({ lang: "hi", ref: "tg_group1" });

    expect(events).toEqual([{ name: "pro_interest", props: { lang: "hi" } }]);
    // On the wire the analytics client adds the ref; nothing else.
    const wire = buildPayload(
      events[0]!,
      "tradekundli.in",
      "https://tradekundli.in/?x=1",
      "tg_group1",
    );
    expect(wire!.props).toEqual({ lang: "hi", ref: "tg_group1" });

    expect(posts).toHaveLength(1);
    expect(Object.keys(posts[0]!).sort()).toEqual(["lang", "ref", "ts", "type"]);
    expect(posts[0]).toEqual({
      type: "pro_interest",
      ref: "tg_group1",
      lang: "hi",
      ts: "2026-12-08T10:00:00.000Z",
    });
    expect(hasProInterest(storage)).toBe(true);
    expect(storage.getItem(PRO_INTEREST_KEY)).toBe("1");
  });

  it("a double-click (even before the first POST finishes) sends once", async () => {
    const { events, posts, handler } = setup();
    await Promise.all([
      handler({ lang: "en", ref: "none" }),
      handler({ lang: "en", ref: "none" }),
      handler({ lang: "en", ref: "none" }),
    ]);
    expect(events).toHaveLength(1);
    expect(posts).toHaveLength(1);
  });

  it("no endpoint configured: event only, no POST, no error", async () => {
    const { events, posts, handler, onSendError } = setup({ sendEnabled: false });
    await handler({ lang: "en", ref: "none" });
    expect(events).toHaveLength(1);
    expect(posts).toHaveLength(0);
    expect(onSendError).not.toHaveBeenCalled();
  });

  it("a failed or throwing POST is swallowed and reported to onSendError", async () => {
    const a = setup({ send: async () => false });
    await expect(a.handler({ lang: "en", ref: "none" })).resolves.toBeUndefined();
    expect(a.onSendError).toHaveBeenCalledOnce();
    const b = setup({ send: () => Promise.reject(new Error("offline")) });
    await expect(b.handler({ lang: "en", ref: "none" })).resolves.toBeUndefined();
    expect(b.onSendError).toHaveBeenCalledOnce();
  });

  it("storage that throws never breaks anything", async () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(hasProInterest(broken)).toBe(false);
    expect(hasProInterest(null)).toBe(false);
    const handler = createProInterestHandler({
      track: () => {},
      send: async () => true,
      sendEnabled: true,
      storage: () => broken,
      now: () => new Date(),
    });
    await expect(handler({ lang: "hi", ref: "none" })).resolves.toBeUndefined();
  });

  it("payload builder and feature lists", () => {
    expect(buildProInterestPayload({ lang: "en", ref: "x" }, new Date(0))).toEqual({
      type: "pro_interest",
      ref: "x",
      lang: "en",
      ts: "1970-01-01T00:00:00.000Z",
    });
    expect(FREE_FEATURES).toHaveLength(4);
    expect(PRO_FEATURES).toHaveLength(6);
    expect(FREE_FEATURES.some((f) => (PRO_FEATURES as readonly string[]).includes(f))).toBe(false);
  });
});
