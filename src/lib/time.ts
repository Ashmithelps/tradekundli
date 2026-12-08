// IST date/time helpers. India has no DST, so IST is always UTC+05:30.

export const IST_OFFSET = "+05:30";
const IST_OFFSET_MINUTES = 330;

const pad = (n: number) => String(n).padStart(2, "0");

function isValidYmd(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1) return false;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= daysInMonth;
}

/**
 * Parse a date string into YYYY-MM-DD. Accepts YYYY-MM-DD (optionally followed by a time),
 * DD-MM-YYYY and DD/MM/YYYY. Returns null if unrecognised or not a real calendar date.
 */
export function parseDate(value: string): string | null {
  const v = value.trim();
  let y: number, m: number, d: number;
  let match = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(v);
  if (match) {
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else {
    match = /^(\d{2})[-/](\d{2})[-/](\d{4})(?:$|[T ])/.exec(v);
    if (!match) return null;
    [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return isValidYmd(y, m, d) ? `${y}-${pad(m)}-${pad(d)}` : null;
}

export type ParsedTime = {
  /** HH:MM:SS in IST */
  time: string;
  /** Date part if the value carried one (converted to IST), else undefined */
  date?: string;
};

/**
 * Parse an execution time. Accepts:
 *  - "HH:MM" / "HH:MM:SS" (assumed IST)
 *  - "YYYY-MM-DD HH:MM:SS" / "YYYY-MM-DDTHH:MM:SS" (assumed IST)
 *  - the same with an explicit offset or Z, which is converted to IST
 * Returns null if unrecognised or out of range.
 */
export function parseTime(value: string): ParsedTime | null {
  const v = value.trim();

  const bare = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(v);
  if (bare) {
    const t = hms(bare[1], bare[2], bare[3]);
    return t ? { time: t } : null;
  }

  const full =
    /^(\d{4}-\d{2}-\d{2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/.exec(
      v,
    );
  if (!full) return null;
  const date = parseDate(full[1] ?? "");
  const t = hms(full[2], full[3], full[4]);
  if (!date || !t) return null;

  const offset = full[5];
  if (!offset) return { date, time: t };

  // Convert from the given offset to IST.
  const offsetMinutes = offset === "Z" ? 0 : offsetToMinutes(offset);
  const [hh, mm, ss] = t.split(":").map(Number) as [number, number, number];
  const [y, mo, d] = date.split("-").map(Number) as [number, number, number];
  const utcMs = Date.UTC(y, mo - 1, d, hh, mm, ss) - offsetMinutes * 60_000;
  const ist = new Date(utcMs + IST_OFFSET_MINUTES * 60_000);
  return {
    date: `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())}`,
    time: `${pad(ist.getUTCHours())}:${pad(ist.getUTCMinutes())}:${pad(ist.getUTCSeconds())}`,
  };
}

function hms(h?: string, m?: string, s?: string): string | null {
  const [H, M, S] = [Number(h), Number(m), Number(s ?? "0")];
  if (H > 23 || M > 59 || S > 59) return null;
  return `${pad(H)}:${pad(M)}:${pad(S)}`;
}

function offsetToMinutes(offset: string): number {
  const m = /^([+-])(\d{2}):?(\d{2})$/.exec(offset);
  if (!m) return 0;
  const mins = Number(m[2]) * 60 + Number(m[3]);
  return m[1] === "-" ? -mins : mins;
}

/** Build an IST ISO timestamp: ("2026-11-28", "10:42:13") -> "2026-11-28T10:42:13+05:30". */
export function toIstIso(date: string, time: string): string {
  return `${date}T${time}${IST_OFFSET}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-12-04" -> "4 Dec 2025". Returns the input unchanged if it isn't YYYY-MM-DD. */
export function formatDisplayDate(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
}

/** "2025-12-04T09:20:15+05:30" -> "4 Dec 2025, 09:20:15". */
export function formatDisplayDateTime(istIso: string): string {
  return `${formatDisplayDate(istIso.slice(0, 10))}, ${istIso.slice(11, 19)}`;
}

/** Whole minutes from a to b (ISO strings with offsets). Floors partial minutes. */
export function minutesBetween(a: string, b: string): number {
  return Math.floor((Date.parse(b) - Date.parse(a)) / 60_000);
}

/** IST calendar date (YYYY-MM-DD) of an instant. */
export function istDateOf(instant: Date): string {
  const ist = new Date(instant.getTime() + IST_OFFSET_MINUTES * 60_000);
  return `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())}`;
}

/** 45 -> "45m", 125 -> "2h 5m", 1505 -> "1d 1h 5m", 0 -> "0m". */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  const parts = [d ? `${d}d` : "", h ? `${h}h` : "", mm || (!d && !h) ? `${mm}m` : ""];
  return parts.filter(Boolean).join(" ");
}
