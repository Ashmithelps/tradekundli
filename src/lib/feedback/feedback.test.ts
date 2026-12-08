import { describe, expect, it } from "vitest";
import {
  buildFeedbackPayload,
  buildUpdatesPayload,
  FEEDBACK_TEXT_MAX,
  parseContact,
} from "./index";

const meta = { lang: "hi" as const, ref: "tg_group1" };

describe("buildFeedbackPayload", () => {
  it("only rating, trimmed text, known leak ids, lang and ref", () => {
    const p = buildFeedbackPayload(
      "partly",
      "  revenge wala sahi hai  ",
      ["revenge", "bad_hours", "revenge", "NIFTY25DEC24500CE"],
      meta,
    );
    expect(p).toEqual({
      form: "feedback",
      rating: "partly",
      text: "revenge wala sahi hai",
      leaks: ["revenge", "bad_hours"],
      lang: "hi",
      ref: "tg_group1",
    });
    expect(Object.keys(p).sort()).toEqual(["form", "lang", "leaks", "rating", "ref", "text"]);
  });

  it("caps the text at 500 characters", () => {
    expect(buildFeedbackPayload("yes", "x".repeat(900), [], meta).text).toHaveLength(
      FEEDBACK_TEXT_MAX,
    );
  });
});

describe("parseContact", () => {
  it.each([
    ["Trader@Example.com", { channel: "email", contact: "trader@example.com" }],
    ["98765 43210", { channel: "whatsapp", contact: "+919876543210" }],
    ["+91-98765-43210", { channel: "whatsapp", contact: "+919876543210" }],
    ["09876543210", { channel: "whatsapp", contact: "+919876543210" }],
  ])("%s", (raw, out) => expect(parseContact(raw)).toEqual(out));

  it.each(["", "abc", "12345", "5876543210", "a@b", "98765432101"])("rejects %s", (raw) =>
    expect(parseContact(raw)).toBeNull(),
  );
});

describe("buildUpdatesPayload", () => {
  it("needs consent", () => {
    expect(buildUpdatesPayload("a@b.co", false, meta)).toBeNull();
  });
  it("needs a valid contact", () => {
    expect(buildUpdatesPayload("nope", true, meta)).toBeNull();
  });
  it("carries only contact, consent, lang and ref (no report data)", () => {
    expect(buildUpdatesPayload("a@b.co", true, meta)).toEqual({
      form: "updates",
      channel: "email",
      contact: "a@b.co",
      consent: true,
      lang: "hi",
      ref: "tg_group1",
    });
  });
});
