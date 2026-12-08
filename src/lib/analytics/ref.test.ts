import { describe, expect, it } from "vitest";
import { NO_REF, REF_STORAGE_KEY, refFromUrl, resolveRef, sanitizeRef } from "./ref";

function memStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    m,
  };
}

describe("ref", () => {
  it("sanitizes", () => {
    expect(sanitizeRef("TG_Group1")).toBe("tg_group1");
    expect(sanitizeRef("reel-12")).toBe("reel-12");
    expect(sanitizeRef("a b")).toBeNull();
    expect(sanitizeRef("x".repeat(33))).toBeNull();
    expect(sanitizeRef("<script>")).toBeNull();
  });

  it("reads from URL", () => {
    expect(refFromUrl("https://x.in/?ref=reel_12")).toBe("reel_12");
    expect(refFromUrl("https://x.in/")).toBeNull();
  });

  it("URL ref is saved and wins; later pages reuse it", () => {
    const s = memStore({ [REF_STORAGE_KEY]: "old" });
    expect(resolveRef("https://x.in/?ref=tg_group1", s)).toBe("tg_group1");
    expect(s.m.get(REF_STORAGE_KEY)).toBe("tg_group1");
    expect(resolveRef("https://x.in/privacy", s)).toBe("tg_group1");
  });

  it("no ref anywhere -> none; storage errors are survived", () => {
    expect(resolveRef("https://x.in/", memStore())).toBe(NO_REF);
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(resolveRef("https://x.in/?ref=a1", broken)).toBe("a1");
    expect(resolveRef("https://x.in/", broken)).toBe(NO_REF);
    expect(resolveRef("https://x.in/", null)).toBe(NO_REF);
  });
});
