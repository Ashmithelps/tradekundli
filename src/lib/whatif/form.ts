// The rule form on the report screen, as plain data: which rules are on and the text typed for
// each value. Converting to/from WhatIfRules lives here so the UI holds no logic.
import type { NetRoundTrip } from "../charges";
import { parseRupeesToPaise } from "../money";
import {
  parseHhMm,
  RULE_ORDER,
  type RuleId,
  type WhatIfResult,
  type WhatIfRules,
} from "./simulate";

export type RuleForm = Record<RuleId, { on: boolean; value: string }>;

/** Values shown when a rule is first switched on. */
export const DEFAULT_FORM: RuleForm = {
  dailyLossCapPaise: { on: false, value: "5000" },
  maxTradesPerDay: { on: false, value: "3" },
  noNewTradesAfter: { on: false, value: "14:00" },
  minOptionPremiumPaise: { on: false, value: "20" },
  skipExpiryDayLongOptions: { on: false, value: "" },
  cooldownAfterLossMin: { on: false, value: "15" },
};

/** Rules that take a typed value (the expiry rule is just on/off). */
export const RULE_INPUT: Record<RuleId, "rupees" | "count" | "time" | "minutes" | null> = {
  dailyLossCapPaise: "rupees",
  maxTradesPerDay: "count",
  noNewTradesAfter: "time",
  minOptionPremiumPaise: "rupees",
  skipExpiryDayLongOptions: null,
  cooldownAfterLossMin: "minutes",
};

const MARKET_OPEN = 9 * 60 + 15;
const MARKET_CLOSE = 15 * 60 + 30;

function positiveInt(s: string, min: number): number | null {
  const t = s.trim().replace(/,/g, "");
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= min ? n : null;
}

/** Parsed value for one rule, or null when the text is not valid for it. */
function parseValue(id: RuleId, value: string): number | string | true | null {
  switch (RULE_INPUT[id]) {
    case "rupees": {
      const p = parseRupeesToPaise(value.replace(/,/g, ""));
      return p !== null && p > 0 ? p : null;
    }
    case "count":
      return positiveInt(value, 1);
    case "minutes":
      return positiveInt(value, 1);
    case "time": {
      const m = parseHhMm(value);
      if (m === null || m < MARKET_OPEN || m > MARKET_CLOSE) return null;
      return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    }
    default:
      return true;
  }
}

/** Rules that are on and valid; `invalid` lists rules that are on but whose value can't be used. */
export function rulesFromForm(form: RuleForm): { rules: WhatIfRules; invalid: RuleId[] } {
  const rules: Record<string, number | string | boolean> = {};
  const invalid: RuleId[] = [];
  for (const id of RULE_ORDER) {
    if (!form[id].on) continue;
    const v = parseValue(id, form[id].value);
    if (v === null) invalid.push(id);
    else rules[id] = v;
  }
  return { rules: rules as WhatIfRules, invalid };
}

/** "₹5,000.00" style paise -> "5000" (or "12.5" with paise) for an input box. */
function paiseToInput(p: number): string {
  return p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2);
}

/** A form with exactly these rules on; other rules keep their text from `base` and are off. */
export function formFromRules(rules: WhatIfRules, base: RuleForm = DEFAULT_FORM): RuleForm {
  const form = Object.fromEntries(
    RULE_ORDER.map((id) => [id, { on: false, value: base[id].value }]),
  ) as RuleForm;
  for (const id of RULE_ORDER) {
    const v = rules[id];
    if (v === undefined || v === false) continue;
    const value =
      RULE_INPUT[id] === "rupees" && typeof v === "number"
        ? paiseToInput(v)
        : typeof v === "boolean"
          ? ""
          : String(v);
    form[id] = { on: true, value };
  }
  return form;
}

export type SkippedGroup = { rule: RuleId; trips: NetRoundTrip[]; netPaise: number };

/** Skipped trips grouped by the rule that blocked them, in RULE_ORDER, trips in entry order. */
export function groupSkipped(result: WhatIfResult, trips: readonly NetRoundTrip[]): SkippedGroup[] {
  const byId = new Map(trips.map((t) => [t.id, t]));
  const groups = new Map<RuleId, NetRoundTrip[]>();
  for (const s of result.skipped) {
    const t = byId.get(s.tripId);
    if (!t) continue;
    const list = groups.get(s.rule) ?? [];
    list.push(t);
    groups.set(s.rule, list);
  }
  return RULE_ORDER.filter((r) => groups.has(r)).map((rule) => {
    const ts = groups.get(rule)!;
    return { rule, trips: ts, netPaise: ts.reduce((a, t) => a + t.netPnlPaise, 0) };
  });
}
