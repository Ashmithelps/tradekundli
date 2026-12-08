import { describe, expect, it } from "vitest";
import { buildPayload, EVENT_NAMES, tripBucket, type AnalyticsEvent } from "./events";

describe("tripBucket", () => {
  it.each([
    [0, "0"],
    [1, "1-9"],
    [9, "1-9"],
    [10, "10-50"],
    [50, "10-50"],
    [51, "51-200"],
    [137, "51-200"],
    [200, "51-200"],
    [201, "201-1000"],
    [1000, "201-1000"],
    [1001, "1000+"],
  ])("%i -> %s", (n, b) => expect(tripBucket(n)).toBe(b));
});

describe("buildPayload", () => {
  it("keeps only origin + path of the page URL", () => {
    const p = buildPayload(
      { name: "report_viewed", props: { trips: "10-50" } },
      "tradekundli.in",
      "https://tradekundli.in/?file=NIFTY25DEC24500CE#x",
    );
    expect(p).toEqual({
      name: "report_viewed",
      domain: "tradekundli.in",
      url: "https://tradekundli.in/",
      props: { trips: "10-50" },
    });
  });

  it("drops prop values that are not short codes", () => {
    const sneaky = {
      name: "upload_failed",
      props: { reason: "NIFTY25DEC24500CE 112.35", extra: "₹1,234" },
    } as unknown as AnalyticsEvent;
    expect(buildPayload(sneaky, "d", "https://x.test/")!.props).toEqual({});
  });

  it("rejects unknown event names", () => {
    const e = { name: "trades_uploaded", props: {} } as unknown as AnalyticsEvent;
    expect(buildPayload(e, "d", "https://x.test/")).toBeNull();
  });

  it("attaches ref to every event", () => {
    const p = buildPayload(
      { name: "feature_requested", props: { feature: "tax_report" } },
      "d",
      "https://x.test/?ref=reel_12",
      "reel_12",
    );
    expect(p!.props).toEqual({ feature: "tax_report", ref: "reel_12" });
    expect(p!.url).toBe("https://x.test/");
  });

  it("the allow-list is exactly the agreed events", () => {
    expect([...EVENT_NAMES].sort()).toEqual(
      [
        "pageview",
        "feedback_submitted",
        "feature_requested",
        "updates_signup",
        "card_generated",
        "card_shared",
        "language_toggled",
        "report_viewed",
        "upload_failed",
        "upload_started",
        "pro_interest",
      ].sort(),
    );
  });
});
