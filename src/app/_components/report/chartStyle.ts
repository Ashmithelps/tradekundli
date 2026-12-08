// Shared Ledger chart styling: mono muted ticks, plain tooltip, no gridlines.
const MONO = "var(--font-mono)";
export const TICK = { fill: "var(--muted)", fontSize: 12, fontFamily: MONO };
/** Plain tooltip: paper background, 1px ink border, no radius, no shadow. */
export const TOOLTIP = {
  contentStyle: {
    background: "var(--paper)",
    border: "1px solid var(--ink)",
    borderRadius: 0,
    boxShadow: "none",
    color: "var(--ink)",
    fontSize: 13,
    fontFamily: MONO,
    padding: "6px 10px",
  },
  wrapperStyle: { boxShadow: "none", outline: "none" },
  labelStyle: { color: "var(--muted)" },
  itemStyle: { color: "var(--ink)", padding: 0 },
  cursor: { fill: "var(--track)", stroke: "var(--rule)" },
  isAnimationActive: false,
};
