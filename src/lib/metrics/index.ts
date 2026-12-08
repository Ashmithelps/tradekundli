// Trading metrics that sit beside the leak report.
export {
  breakeven,
  BREAKEVEN_MIN_TRIPS,
  pctRounded,
  type Breakeven,
  type BreakevenBasis,
} from "./breakeven";
export {
  classifyTrips,
  tilt,
  TILT_EXAMPLES,
  TILT_HIGH_RATIO,
  TILT_MIN_TRADES,
  TILT_SOME_RATIO,
  tripSizePaise,
  type Tilt,
  type TiltGroup,
  type TiltLevel,
} from "./tilt";
