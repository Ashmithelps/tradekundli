import { describe, expect, it } from "vitest";
import { trip } from "../leaks/testkit";
import {
  DEFAULT_FORM,
  formFromRules,
  groupSkipped,
  rulesFromForm,
  simulate,
  type RuleForm,
} from ".";

const on = (patch: Partial<Record<keyof RuleForm, string>>): RuleForm => {
  const f = structuredClone(DEFAULT_FORM);
  for (const [k, v] of Object.entries(patch)) f[k as keyof RuleForm] = { on: true, value: v! };
  return f;
};

describe("rule form", () => {
  it("all off -> no rules", () => {
    expect(rulesFromForm(DEFAULT_FORM)).toEqual({ rules: {}, invalid: [] });
  });

  it("parses rupees to paise, counts, minutes and market-hours times", () => {
    const { rules, invalid } = rulesFromForm(
      on({
        dailyLossCapPaise: "5,000",
        maxTradesPerDay: "4",
        noNewTradesAfter: "9:45",
        minOptionPremiumPaise: "20.50",
        skipExpiryDayLongOptions: "",
        cooldownAfterLossMin: "15",
      }),
    );
    expect(invalid).toEqual([]);
    expect(rules).toEqual({
      dailyLossCapPaise: 500000,
      maxTradesPerDay: 4,
      noNewTradesAfter: "09:45",
      minOptionPremiumPaise: 2050,
      skipExpiryDayLongOptions: true,
      cooldownAfterLossMin: 15,
    });
  });

  it("invalid values switch that rule off and are reported", () => {
    const { rules, invalid } = rulesFromForm(
      on({
        dailyLossCapPaise: "abc",
        maxTradesPerDay: "0",
        noNewTradesAfter: "16:00",
        cooldownAfterLossMin: "15",
      }),
    );
    expect(rules).toEqual({ cooldownAfterLossMin: 15 });
    expect(invalid).toEqual(["dailyLossCapPaise", "maxTradesPerDay", "noNewTradesAfter"]);
  });

  it("formFromRules round-trips", () => {
    const rules = {
      noNewTradesAfter: "12:45",
      minOptionPremiumPaise: 2000,
      skipExpiryDayLongOptions: true,
      maxTradesPerDay: 3,
    };
    const form = formFromRules(rules);
    expect(form.minOptionPremiumPaise).toEqual({ on: true, value: "20" });
    expect(form.dailyLossCapPaise.on).toBe(false);
    expect(rulesFromForm(form).rules).toEqual(rules);
  });

  it("groups skipped trips by rule, in rule order", () => {
    const d = "2025-12-04";
    const ts = [
      trip({ id: "A", net: -100, entry: `${d} 14:30`, exit: `${d} 14:40` }),
      trip({ id: "B", net: -200, entry: `${d} 10:00`, exit: `${d} 10:10`, avgEntry: 1000 }),
      trip({ id: "C", net: -300, entry: `${d} 14:50`, exit: `${d} 15:00` }),
    ];
    const groups = groupSkipped(
      simulate(ts, { noNewTradesAfter: "14:00", minOptionPremiumPaise: 2000 }),
      ts,
    );
    expect(groups.map((g) => [g.rule, g.trips.map((t) => t.id), g.netPaise])).toEqual([
      ["noNewTradesAfter", ["A", "C"], -400],
      ["minOptionPremiumPaise", ["B"], -200],
    ]);
  });
});
