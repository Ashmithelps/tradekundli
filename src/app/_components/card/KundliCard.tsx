"use client";

import type { Ref } from "react";
import type { Dict } from "@/i18n";
import { CARD_SIZES, type CardBadge, type CardData, type CardSize } from "@/lib/card";
import { formatInr, moneyTone, type MoneyTone } from "@/lib/money";
import { SITE_HOST } from "@/lib/site";

// Fixed-pixel layout (the PNG is exactly 1080 wide), so inline styles, not responsive classes.
// Same "Ledger" palette as the site (literal values: the PNG must not depend on page CSS).
const C = {
  paper: "#f6f6f4",
  ink: "#111111",
  muted: "#5c5c58",
  faint: "#8a8a84",
  rule: "#d4d4cf",
  track: "#e4e4df",
  loss: "#b42318",
  profit: "#0a7d4f",
};
/** Colour means the sign of money only. */
const TONE: Record<MoneyTone, string> = { profit: C.profit, loss: C.loss, neutral: C.ink };
const SANS = "var(--font-instrument), ui-sans-serif, system-ui, sans-serif";
const MONO = "var(--font-jetbrains), ui-monospace, monospace";
const NUM = { fontVariantNumeric: "tabular-nums" } as const;

/** Whole rupees for the card: "₹1,23,222". */
const rupees = (paise: number) => formatInr(Math.round(paise / 100) * 100).replace(/\.00$/, "");

export function badgeLabel(t: Dict, b: CardBadge): string {
  if (b.kind === "clean") return t.card.badges.clean[b.id];
  if (b.id === "bad_hours") return t.card.badges.leak.bad_hours(b.slot ?? "");
  return t.card.badges.leak[b.id];
}

export function punchlineText(t: Dict, d: CardData): string {
  const p = d.punchline;
  if (p.kind === "few") return t.card.punchFew(p.trips);
  if (p.kind === "clean") return t.card.punchClean;
  return p.amountPaise === null
    ? t.card.punchLeakPct(p.tripPct, p.habits)
    : t.card.punchLeakAmount(rupees(p.amountPaise), p.habits);
}

const eyebrow = (size: number) =>
  ({
    fontSize: size,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: C.muted,
    fontWeight: 500,
  }) as const;

/** The big number: net P&L when amounts are shown, otherwise the Kundli score. */
function HeroNumber({ t, data, story }: { t: Dict; data: CardData; story: boolean }) {
  const net = data.netPnlPaise;
  if (net !== null) {
    const text = `${net > 0 ? "+" : net < 0 ? "−" : ""}${rupees(Math.abs(net))}`;
    const fontSize = (story ? 1.15 : 1) * (text.length <= 7 ? 190 : text.length <= 9 ? 160 : 136);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <span style={eyebrow(30)}>{t.card.net}</span>
        <span
          style={{
            ...NUM,
            fontSize,
            color: TONE[moneyTone(net)],
            lineHeight: 0.95,
            fontWeight: 500,
            letterSpacing: "-0.045em",
            whiteSpace: "nowrap",
          }}
        >
          {text}
        </span>
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <span style={eyebrow(30)}>{t.card.score}</span>
      <span style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
        <span
          style={{
            ...NUM,
            fontSize: story ? 260 : 220,
            lineHeight: 0.95,
            fontWeight: 500,
            letterSpacing: "-0.045em",
          }}
        >
          {data.score ?? "—"}
        </span>
        <span style={{ ...NUM, fontSize: story ? 80 : 64, color: C.faint }}>/ 100</span>
      </span>
    </div>
  );
}

function Stats({ t, data }: { t: Dict; data: CardData }) {
  const items: [string, string][] = [
    [t.card.winRate, `${data.winRatePct}%`],
    [t.card.trips, data.trips.toLocaleString("en-IN")],
  ];
  // With amounts shown the hero is the net, so the score moves down here.
  if (data.netPnlPaise !== null)
    items.push([t.card.score, data.score === null ? "—" : `${data.score}/100`]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", borderTop: `2px solid ${C.ink}` }}>
        {items.map(([label, value], i) => (
          <div
            key={label}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              padding: "26px 0 0",
              paddingLeft: i === 0 ? 0 : 32,
              borderLeft: i === 0 ? "none" : `2px solid ${C.rule}`,
            }}
          >
            <span style={{ fontSize: 28, color: C.muted }}>{label}</span>
            <span style={{ ...NUM, fontSize: 64, fontWeight: 500, letterSpacing: "-0.02em" }}>
              {value}
            </span>
          </div>
        ))}
      </div>
      {(data.breakeven || data.tilt) && (
        <span style={{ display: "flex", gap: 36, fontSize: 30, color: C.muted }}>
          {data.breakeven && (
            <span>
              {t.card.breakevenLabel} ·{" "}
              <span style={{ ...NUM, color: C.ink, fontWeight: 500 }}>
                {t.card.breakeven(data.breakeven.needPct, data.breakeven.havePct)}
              </span>
            </span>
          )}
          {data.tilt && (
            <span style={{ color: data.tilt === "steady" ? C.muted : C.ink, fontWeight: 500 }}>
              {t.card.tilt(t.card.tiltLevels[data.tilt])}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

function Rows({ t, data, story }: { t: Dict; data: CardData; story: boolean }) {
  if (data.badges.length === 0)
    return (
      <p
        style={{
          margin: 0,
          fontSize: 34,
          color: C.muted,
          borderTop: `2px solid ${C.ink}`,
          paddingTop: 28,
        }}
      >
        {t.card.noBadges(data.minTrips)}
      </p>
    );
  const pad = story ? 34 : 24;
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ ...eyebrow(26), marginBottom: 18 }}>{t.card.badgesTitle}</span>
      {data.badges.map((b, i) => (
        <div
          key={`${b.kind}-${b.id}`}
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 32,
            padding: `${pad}px 0`,
            borderTop: `2px solid ${i === 0 ? C.ink : C.rule}`,
            borderBottom: i === data.badges.length - 1 ? `2px solid ${C.rule}` : "none",
          }}
        >
          <span style={{ ...NUM, fontFamily: MONO, fontSize: 30, color: C.muted, width: 52 }}>
            {String(i + 1).padStart(2, "0")}
          </span>
          <span
            style={{
              flex: 1,
              fontSize: 44,
              fontWeight: 500,
              color: C.ink,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {badgeLabel(t, b)}
            {b.kind === "leak" && b.lowConfidence && (
              <span style={{ fontSize: 28, fontWeight: 400, color: C.muted }}>
                {" "}
                ({t.card.lowConfidence})
              </span>
            )}
          </span>
          {b.kind === "leak" && b.impactPaise !== null && (
            <span style={{ ...NUM, fontFamily: MONO, fontSize: 40, color: TONE.loss }}>
              −{rupees(b.impactPaise)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** The share image. Rendered at its real pixel size; ShareCard scales it for the preview. */
export function KundliCard({
  data,
  size,
  t,
  ref,
}: {
  data: CardData;
  size: CardSize;
  t: Dict;
  ref?: Ref<HTMLDivElement>;
}) {
  const { width, height } = CARD_SIZES[size];
  const story = size === "story";

  return (
    <div
      ref={ref}
      style={{
        width,
        height,
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
        padding: story ? "120px 88px 110px" : "72px 80px 64px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: C.paper,
        color: C.ink,
        fontFamily: SANS,
      }}
    >
      {/* Period */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          borderBottom: `2px solid ${C.ink}`,
          paddingBottom: 24,
        }}
      >
        <span style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.01em" }}>
          {t.card.shareTitle}
        </span>
        {data.period && (
          <span style={{ ...NUM, fontFamily: MONO, fontSize: 28, color: C.muted }}>
            {data.period}
          </span>
        )}
      </div>

      {/* Hero + punchline */}
      <div style={{ display: "flex", flexDirection: "column", gap: story ? 48 : 32 }}>
        <HeroNumber t={t} data={data} story={story} />
        <p style={{ margin: 0, fontSize: story ? 50 : 42, lineHeight: 1.25, maxWidth: 900 }}>
          {punchlineText(t, data)}
        </p>
      </div>

      <Stats t={t} data={data} />

      <Rows t={t} data={data} story={story} />

      {/* Footer: wordmark + URL */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          borderTop: `2px solid ${C.ink}`,
          paddingTop: 24,
        }}
      >
        <span style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.01em" }}>
          {t.meta.appName}
        </span>
        <span style={{ fontSize: 28, color: C.muted }}>
          {t.card.cta} · <span style={{ fontFamily: MONO, color: C.ink }}>{SITE_HOST}</span>
        </span>
      </div>
    </div>
  );
}
