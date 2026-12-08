// Generates fixtures/synthetic/demo_month.csv: a SYNTHETIC Zerodha-style F&O tradebook (~5 weeks of
// NIFTY weekly options) with deliberate bad habits so every leak detector has something to find.
// Deterministic (seeded), so the output is stable. No real data involved.
import { writeFileSync } from "node:fs";
import { join } from "node:path";

let seed = 20251110;
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2 ** 31;
  return seed / 2 ** 31;
};
const between = (a: number, b: number) => a + rand() * (b - a);

const LOT = 75;
const pad = (n: number) => String(n).padStart(2, "0");
const tick = (rupees: number) => Math.max(0.05, Math.round(rupees * 20) / 20);
const money = (r: number) => r.toFixed(2);

// Weekly expiries (Tuesdays) that are not the monthly (last-Tuesday) expiry.
const EXPIRIES = ["2025-11-11", "2025-11-18", "2025-12-02", "2025-12-09", "2025-12-16"];
const MONTH_CODE: Record<string, string> = { "11": "N", "12": "D" };

/** Weekdays from the Wednesday before an expiry Tuesday up to the expiry. */
function weekDays(expiry: string): string[] {
  const e = new Date(`${expiry}T00:00:00Z`);
  const out: string[] = [];
  for (let back = 6; back >= 0; back--) {
    const d = new Date(e.getTime() - back * 86_400_000);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

function symbol(expiry: string, strike: number, kind: "CE" | "PE") {
  const [y, m, d] = expiry.split("-");
  return `NIFTY${y!.slice(2)}${MONTH_CODE[m!]}${d}${strike}${kind}`;
}

type Row = string[];
const rows: Row[] = [];
let tradeNo = 1000000;
let orderNo = 5000000;

const hhmmss = (mins: number, sec = Math.floor(rand() * 60)) =>
  `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}:${pad(sec)}`;

/** One round trip = buy then sell (optionally as two fills for the entry order). */
function roundTrip(o: {
  date: string;
  expiry: string;
  entryMin: number;
  holdMin: number;
  entry: number;
  pnlPerUnit: number;
  lots?: number;
}) {
  const kind = rand() < 0.5 ? "CE" : "PE";
  const strike = 50 * Math.round(between(25300, 26300) / 50);
  const sym = symbol(o.expiry, strike, kind);
  const qty = LOT * (o.lots ?? 1);
  const entry = tick(o.entry);
  const exit = tick(o.entry + o.pnlPerUnit);
  const exitMin = Math.min(o.entryMin + o.holdMin, 15 * 60 + 28);
  const base = [sym, "", o.date, "NFO", "FO", "", ""];
  const tail = (t: string) => [`${o.date}T${t}`, o.expiry];

  const buyOrder = String(orderNo++);
  const entryTime = hhmmss(o.entryMin);
  if (qty >= 150 && rand() < 0.5) {
    // partial fill: same order, two trades
    const first = LOT;
    rows.push([
      ...base.slice(0, 6),
      "buy",
      "false",
      `${first}.000000`,
      money(entry),
      String(tradeNo++),
      buyOrder,
      ...tail(entryTime),
    ]);
    rows.push([
      ...base.slice(0, 6),
      "buy",
      "false",
      `${qty - first}.000000`,
      money(tick(entry + 0.05)),
      String(tradeNo++),
      buyOrder,
      ...tail(entryTime),
    ]);
  } else {
    rows.push([
      ...base.slice(0, 6),
      "buy",
      "false",
      `${qty}.000000`,
      money(entry),
      String(tradeNo++),
      buyOrder,
      ...tail(entryTime),
    ]);
  }
  rows.push([
    ...base.slice(0, 6),
    "sell",
    "false",
    `${qty}.000000`,
    money(exit),
    String(tradeNo++),
    String(orderNo++),
    ...tail(hhmmss(exitMin)),
  ]);
  return { exitMin, won: exit > entry };
}

for (const expiry of EXPIRIES) {
  const days = weekDays(expiry);
  days.forEach((date, di) => {
    const isExpiryDay = date === expiry;
    // One "tilt" day per week: lots of trades, mostly losing (overtrading).
    const tilt = di === 1;
    let t = 9 * 60 + 15;

    // Opening-bell habit: 1-2 trades in the 09:15-09:45 slot that mostly lose (bad hours).
    const opening = 1 + (rand() < 0.5 ? 1 : 0);
    for (let k = 0; k < opening; k++) {
      const won = rand() < 0.15;
      const r = roundTrip({
        date,
        expiry,
        entryMin: t + 1 + Math.floor(rand() * 6),
        holdMin: won ? 8 + Math.floor(rand() * 8) : 22 + Math.floor(rand() * 6),
        entry: between(90, 160),
        pnlPerUnit: won ? between(4, 9) : -between(22, 34),
      });
      t = r.exitMin + 3;
    }

    // Regular trades: winners cut quickly, losers held long (holding losers).
    t = Math.max(t, 10 * 60 + Math.floor(rand() * 20));
    const n = tilt ? 9 + Math.floor(rand() * 3) : 2 + Math.floor(rand() * 2);
    for (let k = 0; k < n && t < 14 * 60 + 30; k++) {
      const won = rand() < (tilt ? 0.2 : 0.7);
      const r = roundTrip({
        date,
        expiry,
        entryMin: t,
        holdMin: won ? 6 + Math.floor(rand() * 14) : 30 + Math.floor(rand() * 50),
        entry: between(80, 200),
        pnlPerUnit: won ? between(8, 20) : tilt ? -between(16, 28) : -between(8, 16),
        lots: rand() < 0.3 ? 2 : 1,
      });
      // Revenge: after a loss, jump straight back in within a few minutes, and usually lose.
      if (!r.won && rand() < (tilt ? 0.6 : 0.35)) {
        const rv = roundTrip({
          date,
          expiry,
          entryMin: r.exitMin + 2 + Math.floor(rand() * 6),
          holdMin: 25 + Math.floor(rand() * 25),
          entry: between(90, 180),
          pnlPerUnit: rand() < 0.15 ? between(3, 8) : -between(12, 22),
          lots: 2,
        });
        t = rv.exitMin + 15 + Math.floor(rand() * 20);
      } else {
        t = r.exitMin + 15 + Math.floor(rand() * 25);
      }
    }

    // Expiry-day lottery tickets: cheap OTM options bought after 13:30, mostly decaying.
    if (isExpiryDay) {
      for (let k = 0; k < 2; k++) {
        const entry = between(4, 14);
        roundTrip({
          date,
          expiry,
          entryMin: 13 * 60 + 35 + k * 25,
          holdMin: 20 + Math.floor(rand() * 30),
          entry,
          pnlPerUnit: rand() < 0.15 ? entry * 1.5 : -entry * between(0.6, 0.9),
          lots: 2,
        });
      }
    }
  });
}

const header =
  "symbol,isin,trade_date,exchange,segment,series,trade_type,auction,quantity,price,trade_id,order_id,order_execution_time,expiry_date";
const out = join(process.cwd(), "fixtures/synthetic/demo_month.csv");
writeFileSync(out, [header, ...rows.map((r) => r.join(","))].join("\n") + "\n", "utf8");
console.log(`Wrote ${rows.length} rows to fixtures/synthetic/demo_month.csv`);
