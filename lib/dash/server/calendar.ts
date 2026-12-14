// Reads Google Calendar through its private iCal address(es), set in
// DASH_CALENDAR_ICS_URLS (comma-separated). The addresses never reach the
// browser; only today's and this week's events do.
import { cached, fetchWithTimeout } from "./cache";
import { eventsBetween } from "./ics";
import type { Calendar } from "../live";
import { addDays, todayKey } from "../time";

const TZ = "Asia/Tokyo";

function urls(): string[] {
  return (process.env.DASH_CALENDAR_ICS_URLS ?? process.env.DASH_CALENDAR_ICS_URL ?? "")
    .split(",").map((s) => s.trim()).filter((s) => /^https:\/\//.test(s) || /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(s));
}

export function getCalendar(): Promise<Calendar> {
  const list = urls();
  if (!list.length) return Promise.resolve({ configured: false, events: [] });
  return cached("calendar", 5 * 60_000, async () => {
    const today = todayKey(TZ);
    // Tokyo midnight today, to midnight 8 days later (covers this week and next).
    const from = Date.parse(`${today}T00:00:00+09:00`);
    const to = Date.parse(`${addDays(today, 8)}T00:00:00+09:00`);
    const dateKey = (ms: number) => todayKey(TZ, new Date(ms));
    const results = await Promise.allSettled(list.map(async (u, i) => {
      const res = await fetchWithTimeout(u, 10_000);
      if (!res.ok) throw new Error(`calendar ${i + 1}: HTTP ${res.status}`);
      return eventsBetween(await res.text(), from, to, i, TZ, dateKey);
    }));
    const events = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    const failed = results.filter((r) => r.status === "rejected").length;
    return {
      configured: true,
      events: events.sort((a, b) => a.start.localeCompare(b.start)),
      error: failed ? `${failed} of ${list.length} calendars couldn't be read.` : undefined,
    };
  });
}
