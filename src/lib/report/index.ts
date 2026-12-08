// Builds the final KundliReport from matched trades and leak results.
export { analyseTrades, type AnalysisWarning, type TradeAnalysis } from "./analyse";
export {
  buildKundli,
  computeStats,
  kundliScore,
  SCORE_POINTS_PER_PERCENT_OF_TURNOVER,
  type DayPnl,
  type HeadlineStats,
  type KundliCore,
} from "./buildKundli";
export {
  cumulativeSeries,
  generateReport,
  slotSeries,
  type CumulativePoint,
  type KundliReport,
  type SlotPoint,
} from "./generate";
export { headline, type Headline } from "./headline";
