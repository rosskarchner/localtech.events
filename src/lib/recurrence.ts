import { RRule } from "rrule";

// Wall-clock parts of an instant in a time zone.
function wallParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return { y: get("year"), mo: get("month"), d: get("day"), h: get("hour"), mi: get("minute") };
}

// The UTC instant for a wall-clock time in a time zone (handles DST by iterating on the offset).
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, timeZone: string): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ts = guess;
  for (let i = 0; i < 3; i++) {
    const w = wallParts(new Date(ts), timeZone);
    const asUtc = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi);
    const diff = asUtc - guess;
    if (diff === 0) break;
    ts -= diff;
  }
  return new Date(ts);
}

export type SeriesLike = {
  rrule: string;
  first_starts_at: string;
  duration_minutes: number;
  timezone: string;
  until: string | null;
};

// Occurrences of a series between `from` and `to`, keeping the same local start time across DST changes.
export function occurrences(series: SeriesLike, from: Date, to: Date): { starts_at: Date; ends_at: Date }[] {
  const tz = series.timezone;
  const start = wallParts(new Date(series.first_starts_at), tz);
  const floatingStart = new Date(Date.UTC(start.y, start.mo - 1, start.d, start.h, start.mi));
  const opts = RRule.parseString(series.rrule.replace(/^RRULE:/, ""));
  const rule = new RRule({ ...opts, dtstart: floatingStart });
  // search window in floating time, padded a day for zone offsets
  const winFrom = new Date(from.getTime() - 86400000 * 2);
  const winTo = new Date(Math.min(to.getTime(), series.until ? new Date(series.until).getTime() : Infinity) + 86400000 * 2);
  const out: { starts_at: Date; ends_at: Date }[] = [];
  for (const f of rule.between(winFrom, winTo, true)) {
    const s = zonedToUtc(f.getUTCFullYear(), f.getUTCMonth() + 1, f.getUTCDate(), f.getUTCHours(), f.getUTCMinutes(), tz);
    if (s < from || s > to) continue;
    if (series.until && s > new Date(series.until)) continue;
    if (s < new Date(series.first_starts_at)) continue;
    out.push({ starts_at: s, ends_at: new Date(s.getTime() + series.duration_minutes * 60000) });
  }
  return out;
}

export const HORIZON_DAYS = 120;

export function describeRule(rrule: string): string {
  try {
    return RRule.fromString(rrule.replace(/^RRULE:/, "")).toText();
  } catch {
    return "Recurring";
  }
}

// Presets offered in the series form.
export const RULE_PRESETS: { label: string; rule: (weekday: string, nth: number) => string }[] = [
  { label: "Every week", rule: (wd) => `FREQ=WEEKLY;BYDAY=${wd}` },
  { label: "Every other week", rule: (wd) => `FREQ=WEEKLY;INTERVAL=2;BYDAY=${wd}` },
  { label: "Monthly, same weekday (e.g. 2nd Tuesday)", rule: (wd, nth) => `FREQ=MONTHLY;BYDAY=${nth > 4 ? -1 : nth}${wd}` },
  { label: "Monthly, last weekday of month (e.g. last Thursday)", rule: (wd) => `FREQ=MONTHLY;BYDAY=-1${wd}` },
];
