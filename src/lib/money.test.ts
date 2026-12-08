import { describe, expect, it } from "vitest";
import {
  formatInr,
  formatInrCompact,
  formatInrWhole,
  formatSignedInr,
  moneyTone,
  parseRupeesToPaise,
} from "./money";

describe("parseRupeesToPaise", () => {
  it("converts exactly, without float drift", () => {
    expect(parseRupeesToPaise("123.45")).toBe(12345);
    expect(parseRupeesToPaise("0.05")).toBe(5);
    expect(parseRupeesToPaise("24500")).toBe(2450000);
    expect(parseRupeesToPaise("1.1")).toBe(110);
    // 0.29 * 100 = 28.999999999999996 in floats; must still be 29.
    expect(parseRupeesToPaise("0.29")).toBe(29);
    expect(parseRupeesToPaise("59210.40")).toBe(5921040);
  });
  it("accepts commas, whitespace and trailing zero decimals", () => {
    expect(parseRupeesToPaise("1,23,456.78")).toBe(12345678);
    expect(parseRupeesToPaise(" 7.000000 ")).toBe(700);
  });
  it("rejects junk, negatives and sub-paise precision", () => {
    expect(parseRupeesToPaise("")).toBeNull();
    expect(parseRupeesToPaise("abc")).toBeNull();
    expect(parseRupeesToPaise("-1.00")).toBeNull();
    expect(parseRupeesToPaise("1.005")).toBeNull();
    expect(parseRupeesToPaise("1e3")).toBeNull();
  });
});

describe("formatInr", () => {
  it("uses Indian digit grouping", () => {
    expect(formatInr(12345678)).toBe("₹1,23,456.78");
    expect(formatInr(5)).toBe("₹0.05");
    expect(formatInr(99999)).toBe("₹999.99");
    expect(formatInr(100000)).toBe("₹1,000.00");
    expect(formatInr(1234567800)).toBe("₹1,23,45,678.00");
    expect(formatInr(-266250)).toBe("−₹2,662.50");
  });
});

describe("formatSignedInr", () => {
  it("always shows a sign", () => {
    expect(formatSignedInr(108750)).toBe("+₹1,087.50");
    expect(formatSignedInr(-266250)).toBe("−₹2,662.50");
    expect(formatSignedInr(0)).toBe("₹0.00");
  });
});

describe("formatInrCompact", () => {
  it("uses K / L / Cr", () => {
    expect(formatInrCompact(95000)).toBe("₹950");
    expect(formatInrCompact(1250000)).toBe("₹13K");
    expect(formatInrCompact(950000)).toBe("₹9.5K");
    expect(formatInrCompact(-12000000)).toBe("−₹1.2L");
    expect(formatInrCompact(3_40_00_00_000)).toBe("₹3.4Cr");
    expect(formatInrCompact(0)).toBe("₹0");
  });
});

describe("formatInrWhole", () => {
  it("rounds to whole rupees with Indian grouping", () => {
    expect(formatInrWhole(296998)).toBe("₹2,970");
    expect(formatInrWhole(345357)).toBe("₹3,454");
    expect(formatInrWhole(12345650)).toBe("₹1,23,457");
    expect(formatInrWhole(-34550)).toBe("−₹346");
    expect(formatInrWhole(0)).toBe("₹0");
    expect(formatInrWhole(49)).toBe("₹0");
  });
});

describe("moneyTone", () => {
  it("profit, loss, neutral", () => {
    expect(moneyTone(1)).toBe("profit");
    expect(moneyTone(123456)).toBe("profit");
    expect(moneyTone(-1)).toBe("loss");
    expect(moneyTone(0)).toBe("neutral");
    expect(moneyTone(-0)).toBe("neutral");
  });
});
