import { describe, expect, it } from "vitest";
import {
  analyticsOrigin,
  buildPolicy,
  connectOrigins,
  inlineScripts,
  injectCsp,
  sha256,
} from "./csp";

const html =
  '<!DOCTYPE html><html><head><meta charSet="utf-8"/><script src="/a.js" async=""></script>' +
  "<script>self.__next_f.push([1])</script></head><body><script>alert(1)</script></body></html>";

describe("csp", () => {
  it("finds only inline scripts", () => {
    expect(inlineScripts(html)).toEqual(["self.__next_f.push([1])", "alert(1)"]);
  });

  it("hashes like the browser (sha256, base64)", () => {
    // echo -n 'alert(1)' | openssl dgst -sha256 -binary | base64
    expect(sha256("alert(1)")).toBe("'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='");
  });

  it("connect-src is self only, plus the analytics origin when configured", () => {
    expect(buildPolicy([], [])).toContain("connect-src 'self';");
    const p = buildPolicy(["'sha256-x'", "'sha256-x'"], ["https://plausible.io"]);
    expect(p).toContain("connect-src 'self' https://plausible.io;");
    expect(p).toContain("script-src 'self' 'sha256-x';");
    expect(p).not.toContain("unsafe-eval");
  });

  it("connectOrigins: analytics and feedback hosts only when configured", () => {
    expect(connectOrigins({})).toEqual([]);
    expect(
      connectOrigins({
        NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "tradekundli.in",
        NEXT_PUBLIC_FEEDBACK_ENDPOINT: "https://formspree.io/f/abc123",
      }),
    ).toEqual(["https://plausible.io", "https://formspree.io"]);
    expect(connectOrigins({ NEXT_PUBLIC_FEEDBACK_ENDPOINT: "http://insecure.test/f" })).toEqual([]);
  });

  it("analyticsOrigin", () => {
    expect(analyticsOrigin({})).toBeNull();
    expect(analyticsOrigin({ NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "tradekundli.in" })).toBe(
      "https://plausible.io",
    );
    expect(
      analyticsOrigin({
        NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "x",
        NEXT_PUBLIC_PLAUSIBLE_HOST: "https://stats.example.org/",
      }),
    ).toBe("https://stats.example.org");
  });

  it("injects the meta tag after charset, before every script", () => {
    const out = injectCsp(html, "default-src 'self'");
    expect(out.indexOf("Content-Security-Policy")).toBeLessThan(out.indexOf("<script"));
    expect(out.indexOf('charSet="utf-8"')).toBeLessThan(out.indexOf("Content-Security-Policy"));
    expect(() => injectCsp(out, "x")).toThrow();
  });
});
