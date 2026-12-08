import { describe, expect, it } from "vitest";
import {
  formatDisplayDate,
  formatDisplayDateTime,
  formatDuration,
  istDateOf,
  minutesBetween,
  parseDate,
  parseTime,
  toIstIso,
} from "./time";

describe("parseDate", () => {
  it("accepts ISO and Indian formats", () => {
    expect(parseDate("2025-12-04")).toBe("2025-12-04");
    expect(parseDate("2025-12-04T09:20:15")).toBe("2025-12-04");
    expect(parseDate("04-12-2025")).toBe("2025-12-04");
    expect(parseDate("04/12/2025")).toBe("2025-12-04");
  });
  it("rejects impossible or unknown dates", () => {
    expect(parseDate("2025-02-30")).toBeNull();
    expect(parseDate("2024-02-29")).toBe("2024-02-29");
    expect(parseDate("2025-13-01")).toBeNull();
    expect(parseDate("Dec 4")).toBeNull();
    expect(parseDate("")).toBeNull();
  });
});

describe("parseTime", () => {
  it("parses bare times as IST", () => {
    expect(parseTime("09:20:15")).toEqual({ time: "09:20:15" });
    expect(parseTime("9:20")).toEqual({ time: "09:20:00" });
  });
  it("parses date-times without offset as IST", () => {
    expect(parseTime("2025-12-04T09:20:15")).toEqual({ date: "2025-12-04", time: "09:20:15" });
    expect(parseTime("2025-12-04 15:29:59")).toEqual({ date: "2025-12-04", time: "15:29:59" });
  });
  it("converts explicit offsets to IST", () => {
    expect(parseTime("2025-12-04T03:50:15Z")).toEqual({ date: "2025-12-04", time: "09:20:15" });
    expect(parseTime("2025-12-04T09:20:15+05:30")).toEqual({
      date: "2025-12-04",
      time: "09:20:15",
    });
    expect(parseTime("2025-12-03T20:00:00Z")).toEqual({ date: "2025-12-04", time: "01:30:00" });
  });
  it("rejects out-of-range or junk", () => {
    expect(parseTime("24:00:00")).toBeNull();
    expect(parseTime("09:60")).toBeNull();
    expect(parseTime("morning")).toBeNull();
  });
});

describe("toIstIso", () => {
  it("builds an IST ISO string that parses to the right instant", () => {
    const iso = toIstIso("2026-11-28", "10:42:13");
    expect(iso).toBe("2026-11-28T10:42:13+05:30");
    expect(new Date(iso).toISOString()).toBe("2026-11-28T05:12:13.000Z");
  });
});

describe("display formatting", () => {
  it("formats dates and IST timestamps", () => {
    expect(formatDisplayDate("2025-12-04")).toBe("4 Dec 2025");
    expect(formatDisplayDate("junk")).toBe("junk");
    expect(formatDisplayDateTime("2025-12-04T09:20:15+05:30")).toBe("4 Dec 2025, 09:20:15");
  });
});

describe("durations", () => {
  it("minutesBetween floors and works across days", () => {
    expect(minutesBetween("2025-12-04T09:20:15+05:30", "2025-12-04T09:45:02+05:30")).toBe(24);
    expect(minutesBetween("2025-12-04T14:10:06+05:30", "2025-12-05T09:16:40+05:30")).toBe(1146);
  });
  it("istDateOf uses IST, not UTC", () => {
    expect(istDateOf(new Date("2025-12-03T19:00:00Z"))).toBe("2025-12-04");
    expect(istDateOf(new Date("2025-12-03T18:00:00Z"))).toBe("2025-12-03");
  });
  it("formatDuration", () => {
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(125)).toBe("2h 5m");
    expect(formatDuration(1440)).toBe("1d");
    expect(formatDuration(1505)).toBe("1d 1h 5m");
  });
});
