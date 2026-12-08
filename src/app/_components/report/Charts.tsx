"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useI18n } from "@/i18n";
import { DEFAULT_LEAK_CONFIG } from "@/lib/leaks";
import { formatInrCompact, formatSignedInr } from "@/lib/money";
import type { KundliReport } from "@/lib/report";

const MONO = "var(--font-mono)";
const TICK = { fill: "var(--muted)", fontSize: 12, fontFamily: MONO };
/** Plain tooltip: paper background, 1px ink border, no radius, no shadow. */
const TOOLTIP = {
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

/** 12-column row: title and note on the left 4 columns, the chart on the right 8. */
function ChartRow({
  id,
  title,
  note,
  heading,
  children,
}: {
  id: string;
  title: string;
  note: string;
  heading: "h2" | "h3";
  children: ReactNode;
}) {
  const H = heading;
  return (
    <div
      role="group"
      aria-labelledby={`${id}-h`}
      className="grid grid-cols-1 gap-6 sm:grid-cols-12"
    >
      <div className="flex flex-col gap-2 sm:col-span-4">
        <H id={`${id}-h`} className={heading === "h2" ? "title-section" : "title-sub"}>
          {title}
        </H>
        <p className="text-muted">{note}</p>
      </div>
      <div className="h-64 w-full sm:col-span-8 sm:h-80">{children}</div>
    </div>
  );
}

export function Charts({ report }: { report: KundliReport }) {
  const { t } = useI18n();
  const { cumulative, slots } = report.series;
  if (cumulative.length === 0) return null;

  return (
    <section
      id="charts"
      aria-labelledby="hours-h"
      className="flex flex-col gap-16 border-t border-rule py-12 sm:py-16"
    >
      <ChartRow
        id="hours"
        heading="h2"
        title={t.charts.heading}
        note={t.charts.slotsNote(DEFAULT_LEAK_CONFIG.badHours.slotMinutes)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={slots} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="label"
              tick={TICK}
              tickLine={false}
              axisLine={false}
              tickFormatter={(l: string) => l.slice(0, 5)}
              interval="preserveStartEnd"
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
              formatter={(v, _n, item) => [
                `${formatSignedInr(Number(v))} · ${t.charts.tripsInSlot((item?.payload as { trips: number })?.trips ?? 0)}`,
                t.charts.slotsY,
              ]}
            />
            <Bar dataKey="netPnlPaise" isAnimationActive={false}>
              {slots.map((s) => (
                <Cell key={s.label} fill={s.netPnlPaise >= 0 ? "var(--profit)" : "var(--loss)"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartRow>

      <ChartRow id="equity" heading="h3" title={t.charts.equityHeading} note={t.charts.equityNote}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={cumulative} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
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
              formatter={(v) => [formatSignedInr(Number(v)), t.charts.equity]}
            />
            <Line
              type="linear"
              dataKey="cumNetPnlPaise"
              stroke="var(--ink)"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3, fill: "var(--ink)", stroke: "var(--paper)" }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartRow>
    </section>
  );
}
