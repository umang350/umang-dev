// Date helpers that always work in the dashboard's timezone (Asia/Tokyo by
// default), whatever timezone the browser happens to be in.

export const DEFAULT_TZ = "Asia/Tokyo";

export function safeTz(tz: string | undefined): string {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz || DEFAULT_TZ });
    return tz || DEFAULT_TZ;
  } catch {
    return DEFAULT_TZ;
  }
}

function parts(d: Date, tz: string) {
  const out: Record<string, string> = {};
  for (const p of new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz(tz), year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d)) out[p.type] = p.value;
  return out;
}

/** YYYY-MM-DD for "now" in tz. */
export function todayKey(tz: string, now = new Date()): string {
  const p = parts(now, tz);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Hour of day (0-23, fractional) in tz. */
export function hourNow(tz: string, now = new Date()): number {
  const p = parts(now, tz);
  return Number(p.hour) + Number(p.minute) / 60;
}

// Calendar arithmetic on YYYY-MM-DD keys, done in UTC so DST never shifts it.
export function addDays(key: string, n: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(key: string): number {
  return (new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function weekStart(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

export function weekKeys(key: string): string[] {
  const start = weekStart(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function formatLong(key: string): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

export function formatShort(key: string): { dow: string; day: string } {
  const d = new Date(`${key}T00:00:00Z`);
  return {
    dow: d.toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short" }),
    day: d.toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }),
  };
}

/** Hours between two HH:MM times, crossing midnight if needed. */
export function sleepHours(bed: string, wake: string): number | null {
  const m = (s: string) => {
    const r = /^(\d{1,2}):(\d{2})$/.exec(s);
    return r ? Number(r[1]) * 60 + Number(r[2]) : null;
  };
  const b = m(bed);
  const w = m(wake);
  if (b === null || w === null) return null;
  let diff = w - b;
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
}
