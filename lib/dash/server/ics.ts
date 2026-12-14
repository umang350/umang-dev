// A small iCalendar (.ics) reader for Google Calendar's "secret address in
// iCal format". Handles all-day and timed events, TZID times, and the common
// recurrence rules (DAILY/WEEKLY/MONTHLY/YEARLY with INTERVAL, COUNT, UNTIL,
// BYDAY, BYMONTHDAY), EXDATE and edited single occurrences (RECURRENCE-ID).
import type { CalEvent } from "../live";

type Prop = { value: string; params: Record<string, string> };
type VEvent = Record<string, Prop[]>;
type Wall = { y: number; m: number; d: number; h: number; mi: number; s: number };

const DAY_CODES = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

function unfold(text: string): string[] {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function parseEvents(text: string): VEvent[] {
  const out: VEvent[] = [];
  let cur: VEvent | null = null;
  let depth = 0; // ignore nested VALARM
  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") { cur = {}; depth = 0; continue; }
    if (!cur) continue;
    if (line.startsWith("BEGIN:")) { depth++; continue; }
    if (line.startsWith("END:")) {
      if (line === "END:VEVENT" && depth === 0) { out.push(cur); cur = null; } else depth--;
      continue;
    }
    if (depth > 0) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const [name, ...rawParams] = line.slice(0, colon).split(";");
    const params: Record<string, string> = {};
    for (const p of rawParams) { const [k, v] = p.split("="); if (k) params[k.toUpperCase()] = (v ?? "").replace(/^"|"$/g, ""); }
    (cur[name.toUpperCase()] ??= []).push({ value: line.slice(colon + 1), params });
  }
  return out;
}

const unescape = (s: string) => s.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

/** Offset (ms) of tz from UTC at a given instant. */
function tzOffset(tz: string, ms: number): number {
  try {
    const p: Record<string, number> = {};
    for (const x of new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms))) {
      if (x.type !== "literal") p[x.type] = Number(x.value);
    }
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - ms;
  } catch {
    return 0;
  }
}

/** Wall-clock time in tz -> UTC instant (ms). */
function wallToUtc(w: Wall, tz: string | null): number {
  const guess = Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, w.s);
  if (!tz) return guess;
  const first = guess - tzOffset(tz, guess);
  return guess - tzOffset(tz, first);
}

function parseWall(v: string): { wall: Wall; utc: boolean; dateOnly: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(v.trim());
  if (!m) return null;
  return {
    wall: { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] ?? 0), mi: +(m[5] ?? 0), s: +(m[6] ?? 0) },
    utc: m[7] === "Z", dateOnly: !m[4],
  };
}

function toInstant(p: Prop, fallbackTz: string): { ms: number; dateOnly: boolean; tz: string | null; wall: Wall } | null {
  const w = parseWall(p.value);
  if (!w) return null;
  if (w.dateOnly) return { ms: Date.UTC(w.wall.y, w.wall.m - 1, w.wall.d), dateOnly: true, tz: null, wall: w.wall };
  const tz = w.utc ? null : p.params.TZID || fallbackTz;
  return { ms: wallToUtc(w.wall, tz), dateOnly: false, tz, wall: w.wall };
}

function parseDuration(v: string): number {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v);
  if (!m) return 0;
  const ms = ((+(m[2] ?? 0) * 7 + +(m[3] ?? 0)) * 86400 + +(m[4] ?? 0) * 3600 + +(m[5] ?? 0) * 60 + +(m[6] ?? 0)) * 1000;
  return m[1] === "-" ? -ms : ms;
}

// Calendar-day arithmetic on y/m/d, in UTC so nothing shifts.
const dayNum = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);
const fromDayNum = (n: number) => { const d = new Date(n * 86400000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const weekday = (n: number) => (new Date(n * 86400000).getUTCDay() + 6) % 7; // 0 = Monday
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

type Rule = { freq: string; interval: number; count?: number; until?: number; byday: { n: number; wd: number }[]; bymonthday: number[]; bymonth: number[] };

function parseRule(v: string): Rule | null {
  const kv: Record<string, string> = {};
  for (const part of v.split(";")) { const [k, val] = part.split("="); if (k) kv[k.toUpperCase()] = val ?? ""; }
  if (!kv.FREQ) return null;
  let until: number | undefined;
  if (kv.UNTIL) {
    const u = parseWall(kv.UNTIL);
    if (u) until = u.dateOnly ? Date.UTC(u.wall.y, u.wall.m - 1, u.wall.d, 23, 59, 59) : wallToUtc(u.wall, null);
  }
  return {
    freq: kv.FREQ, interval: Math.max(1, Number(kv.INTERVAL) || 1), count: kv.COUNT ? Number(kv.COUNT) : undefined, until,
    byday: (kv.BYDAY ? kv.BYDAY.split(",") : []).map((x) => {
      const m = /^([+-]?\d+)?([A-Z]{2})$/.exec(x.trim());
      return m ? { n: m[1] ? Number(m[1]) : 0, wd: DAY_CODES.indexOf(m[2]) } : { n: 0, wd: -1 };
    }).filter((b) => b.wd >= 0),
    bymonthday: kv.BYMONTHDAY ? kv.BYMONTHDAY.split(",").map(Number) : [],
    bymonth: kv.BYMONTH ? kv.BYMONTH.split(",").map(Number) : [],
  };
}

function nthWeekdayMatches(n: number, y: number, m: number, d: number, wd: number): boolean {
  if (weekday(dayNum(y, m, d)) !== wd) return false;
  if (n === 0) return true;
  if (n > 0) return Math.ceil(d / 7) === n;
  return Math.ceil((daysInMonth(y, m) - d + 1) / 7) === -n;
}

/** Does the rule produce an occurrence on this calendar date? */
function matches(r: Rule, start: Wall, n: number): boolean {
  const s = dayNum(start.y, start.m, start.d);
  if (n < s) return false;
  const { y, m, d } = fromDayNum(n);
  if (r.bymonth.length && !r.bymonth.includes(m)) return false;
  switch (r.freq) {
    case "DAILY":
      if ((n - s) % r.interval) return false;
      return !r.byday.length || r.byday.some((b) => b.wd === weekday(n));
    case "WEEKLY": {
      const weeks = Math.floor((n - weekday(n) - (s - weekday(s))) / 7);
      if (weeks % r.interval) return false;
      return r.byday.length ? r.byday.some((b) => b.wd === weekday(n)) : weekday(n) === weekday(s);
    }
    case "MONTHLY": {
      if (((y - start.y) * 12 + (m - start.m)) % r.interval) return false;
      if (r.bymonthday.length) return r.bymonthday.some((x) => (x > 0 ? x === d : daysInMonth(y, m) + x + 1 === d));
      if (r.byday.length) return r.byday.some((b) => nthWeekdayMatches(b.n, y, m, d, b.wd));
      return d === start.d;
    }
    case "YEARLY":
      if ((y - start.y) % r.interval) return false;
      if (r.byday.length && r.bymonth.length) return r.byday.some((b) => nthWeekdayMatches(b.n, y, m, d, b.wd));
      return m === start.m && d === (r.bymonthday[0] ?? start.d);
    default:
      return false;
  }
}

/**
 * Every occurrence overlapping [fromMs, toMs). dateKey(ms) turns an instant
 * into the display date (Tokyo).
 */
export function eventsBetween(ics: string, fromMs: number, toMs: number, calIndex: number, displayTz: string, dateKey: (ms: number) => string): CalEvent[] {
  const calTz = /X-WR-TIMEZONE:([^\r\n]+)/.exec(ics)?.[1]?.trim() || displayTz;
  const raw = parseEvents(ics);
  // Edited single occurrences replace the generated one.
  const overridden = new Set<string>();
  for (const e of raw) {
    const rid = e["RECURRENCE-ID"]?.[0];
    const uid = e.UID?.[0]?.value;
    if (rid && uid) { const i = toInstant(rid, calTz); if (i) overridden.add(`${uid}@${i.ms}`); }
  }
  const out: CalEvent[] = [];

  for (const e of raw) {
    if (e.STATUS?.[0]?.value === "CANCELLED") continue;
    const dtstart = e.DTSTART?.[0] && toInstant(e.DTSTART[0], calTz);
    if (!dtstart) continue;
    const dtend = e.DTEND?.[0] && toInstant(e.DTEND[0], calTz);
    const duration = dtend ? dtend.ms - dtstart.ms : e.DURATION ? parseDuration(e.DURATION[0].value) : dtstart.dateOnly ? 86400000 : 0;
    const uid = e.UID?.[0]?.value ?? `e${out.length}`;
    const title = unescape(e.SUMMARY?.[0]?.value ?? "(No title)");
    const location = e.LOCATION?.[0] ? unescape(e.LOCATION[0].value) : undefined;
    const exdates = new Set<number>();
    for (const ex of e.EXDATE ?? []) for (const v of ex.value.split(",")) { const i = toInstant({ value: v, params: ex.params }, calTz); if (i) exdates.add(i.ms); }

    const push = (startMs: number) => {
      const endMs = startMs + duration;
      if (endMs <= fromMs || startMs >= toMs) return;
      if (dtstart.dateOnly) {
        // An all-day event appears on each date it covers.
        for (let t = startMs; t < endMs; t += 86400000) {
          const key = new Date(t).toISOString().slice(0, 10);
          if (t + 86400000 <= fromMs || t >= toMs) continue;
          out.push({ id: `${uid}:${t}:${calIndex}`, title, start: new Date(t).toISOString(), end: new Date(t + 86400000).toISOString(), date: key, allDay: true, location, calendar: calIndex });
        }
      } else {
        out.push({ id: `${uid}:${startMs}:${calIndex}`, title, start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString(), date: dateKey(startMs), allDay: false, location, calendar: calIndex });
      }
    };

    const rule = e.RRULE?.[0] && parseRule(e.RRULE[0].value);
    if (!rule || e["RECURRENCE-ID"]) { push(dtstart.ms); continue; }

    const startDay = dayNum(dtstart.wall.y, dtstart.wall.m, dtstart.wall.d);
    const lastDay = Math.floor((toMs + 2 * 86400000) / 86400000);
    let made = 0;
    for (let n = startDay; n <= lastDay; n++) {
      if (!matches(rule, dtstart.wall, n)) continue;
      const { y, m, d } = fromDayNum(n);
      const ms = dtstart.dateOnly ? Date.UTC(y, m - 1, d) : wallToUtc({ ...dtstart.wall, y, m, d }, dtstart.tz);
      if (rule.until !== undefined && ms > rule.until) break;
      made++;
      if (rule.count !== undefined && made > rule.count) break;
      if (exdates.has(ms) || overridden.has(`${uid}@${ms}`)) continue;
      push(ms);
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}
