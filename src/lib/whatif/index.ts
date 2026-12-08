// "What if you had rules?": replay the trader's own round trips with simple rules applied.
export {
  mergeEquity,
  noRules,
  parseHhMm,
  RULE_ORDER,
  simulate,
  summarise,
  type EquityPoint,
  type EquityRow,
  type RuleId,
  type WhatIfResult,
  type WhatIfRules,
  type WhatIfSummary,
} from "./simulate";
export {
  EARLIEST_SUGGESTED_CUTOFF,
  medianTripsPerDay,
  suggestRules,
  SUGGESTED_COOLDOWN_MIN,
  SUGGESTED_MIN_PREMIUM_PAISE,
} from "./suggest";
export {
  DEFAULT_FORM,
  formFromRules,
  groupSkipped,
  RULE_INPUT,
  rulesFromForm,
  type RuleForm,
  type SkippedGroup,
} from "./form";
