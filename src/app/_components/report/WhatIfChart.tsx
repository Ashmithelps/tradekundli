"use client";

import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useI18n } from "@/i18n";
import { formatInrCompact, formatSignedInr } from "@/lib/money";
import type { EquityRow } from "@/lib/whatif";
import { TICK, TOOLTIP } from "./chartStyle";

/** Both equity curves on one chart: actual in --faint, with rules in --ink, no fill. */
export function WhatIfChart({ rows }: { rows: EquityRow[] }) {
  const { t } = useI18n();
  const data = rows.map((r, i) => ({ n: i + 1, actual: r.actual, simulated: r.simulated }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
        <XAxis
          dataKey="n"
          tick={TICK}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
          minTickGap={28}
        />
        <YAxis
          tick={TICK}
          tickLine={false}
          axisLine={false}
          width={60}
          tickFormatter={(v: number) => formatInrCompact(v)}
        />
        <ReferenceLine y={0} stroke="var(--ink)" strokeWidth={1} />
        <Tooltip
          {...TOOLTIP}
          cursor={{ stroke: "var(--rule)" }}
          labelFormatter={(n) => t.charts.tripN(Number(n))}
          formatter={(v, name) => [
            formatSignedInr(Number(v)),
            name === "actual" ? t.whatIf.actual : t.whatIf.withRules,
          ]}
        />
        <Line
          type="linear"
          dataKey="actual"
          stroke="var(--faint)"
          strokeWidth={1.5}
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
        <Line
          type="linear"
          dataKey="simulated"
          stroke="var(--ink)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 3, fill: "var(--ink)", stroke: "var(--paper)" }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
