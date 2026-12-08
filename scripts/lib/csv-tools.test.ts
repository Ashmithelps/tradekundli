import { describe, expect, it } from "vitest";
import {
  coarseSymbolPattern,
  findColumn,
  makeIdMapper,
  normaliseDate,
  priceColumns,
  randomFactor,
  shiftPrice,
  symbolShape,
  toPaise,
  underlyingOf,
  valueShape,
} from "./csv-tools";

describe("findColumn", () => {
  it("matches case- and space-insensitively", () => {
    expect(findColumn(["Symbol", "Trade ID", "price"], ["trade_id"])).toBe(1);
    expect(findColumn(["a", "b"], ["trade_id"])).toBe(-1);
  });
});

describe("priceColumns", () => {
  it("finds every price-like column", () => {
    expect(priceColumns(["symbol", "price", "quantity", "avg_price"])).toEqual([1, 3]);
  });
});

describe("underlyingOf", () => {
  it("extracts the leading name", () => {
    expect(underlyingOf("NIFTY24D1924000CE")).toBe("NIFTY");
    expect(underlyingOf("BANKNIFTY24DECFUT")).toBe("BANKNIFTY");
    expect(underlyingOf("M&M24DECFUT")).toBe("M&M");
    expect(underlyingOf("BAJAJ-AUTO24DEC9000PE")).toBe("BAJAJ-AUTO");
  });
  it("falls back to the whole symbol", () => {
    expect(underlyingOf("RELIANCE")).toBe("RELIANCE");
  });
});

describe("toPaise", () => {
  it("parses decimals exactly", () => {
    expect(toPaise("123.45")).toBe(12345);
    expect(toPaise("0.05")).toBe(5);
    expect(toPaise("7")).toBe(700);
    expect(toPaise("1.5")).toBe(150);
    expect(toPaise("1.005")).toBe(101);
  });
  it("rejects junk", () => {
    expect(toPaise("")).toBeNull();
    expect(toPaise("abc")).toBeNull();
    expect(toPaise("-1")).toBeNull();
  });
});

describe("shiftPrice", () => {
  it("scales and rounds to the 5-paise tick", () => {
    expect(shiftPrice("100.00", 1.03)).toBe("103.00");
    expect(shiftPrice("100.00", 0.97)).toBe("97.00");
    expect(shiftPrice("12.35", 1.01)).toBe("12.45");
  });
  it("never rounds a non-zero price to zero", () => {
    expect(shiftPrice("0.05", 0.97)).toBe("0.05");
  });
  it("leaves blanks and junk unchanged", () => {
    expect(shiftPrice("", 1.02)).toBe("");
    expect(shiftPrice("n/a", 1.02)).toBe("n/a");
  });
});

describe("makeIdMapper", () => {
  it("maps the same id to the same fake id", () => {
    const map = makeIdMapper("O");
    expect(map("998877")).toBe("O000001");
    expect(map("112233")).toBe("O000002");
    expect(map("998877")).toBe("O000001");
  });
  it("keeps blanks blank", () => {
    expect(makeIdMapper("T")("")).toBe("");
  });
});

describe("randomFactor", () => {
  it("stays within bounds", () => {
    expect(randomFactor(0.97, 1.03, () => 0)).toBe(0.97);
    expect(randomFactor(0.97, 1.03, () => 1)).toBeCloseTo(1.03);
  });
});

describe("symbol patterns", () => {
  it("coarse pattern", () => {
    expect(coarseSymbolPattern("NIFTY24D1924000CE")).toBe("NIFTY..CE");
    expect(coarseSymbolPattern("BANKNIFTY24DECFUT")).toBe("BANKNIFTY..FUT");
  });
  it("fine shape distinguishes weekly from monthly", () => {
    expect(symbolShape("NIFTY24D1924000CE")).toBe("NIFTY 99A9999999 CE");
    expect(symbolShape("NIFTY24DEC24000CE")).toBe("NIFTY 99AAA99999 CE");
    expect(symbolShape("NIFTY24DECFUT")).toBe("NIFTY 99AAA FUT");
  });
});

describe("valueShape", () => {
  it("abstracts digits and letters", () => {
    expect(valueShape("2024-12-19T09:20:15")).toBe("9999-99-99A99:99:99");
  });
});

describe("normaliseDate", () => {
  it("handles ISO and Indian formats", () => {
    expect(normaliseDate("2024-12-19")).toBe("2024-12-19");
    expect(normaliseDate("2024-12-19T09:20:15")).toBe("2024-12-19");
    expect(normaliseDate("19-12-2024")).toBe("2024-12-19");
    expect(normaliseDate("19/12/2024 09:20")).toBe("2024-12-19");
    expect(normaliseDate("Dec 19")).toBeNull();
  });
});
