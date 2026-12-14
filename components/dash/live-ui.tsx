import React from "react";
import type { CalEvent, Live, Weather, WeatherKind } from "../../lib/dash/live";
import { hourNow, todayKey, addDays } from "../../lib/dash/time";
import { Card, cx } from "./ui";

export function WeatherIcon({ kind, className = "h-6 w-6" }: { kind: WeatherKind; className?: string }) {
  const sun = <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>;
  const cloud = <path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 18z" />;
  const paths: Record<WeatherKind, React.ReactNode> = {
    clear: sun,
    partly: <><path d="M8 3v1.5M3.5 8H2M4.5 4.5l1 1M12.5 4.5l-1 1" /><path d="M5.6 10a3 3 0 0 1 5.6-2" />{cloud}</>,
    cloud,
    fog: <path d="M4 10h16M3 14h18M6 18h12" />,
    rain: <>{cloud}<path d="M9 21l1-2M13 21l1-2" /></>,
    snow: <>{cloud}<path d="M9 21h.01M13 21h.01M11 23h.01" /></>,
    storm: <>{cloud}<path d="M12 18l-2 4h3l-2 3" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {paths[kind]}
    </svg>
  );
}

export const fmtTime = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** Weather block for the blue masthead. */
export function MastheadWeather({ w }: { w: Weather | null }) {
  if (!w) return <p className="text-sm text-dash-cream/70">Weather is loading…</p>;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <WeatherIcon kind={w.now.kind} className="h-12 w-12 text-dash-cream" />
        <p className="font-dash-display text-[64px] leading-none text-dash-cream">{w.now.temp}°</p>
        <div className="text-sm leading-snug text-dash-cream/85">
          <p className="font-semibold text-dash-cream">{w.now.label}</p>
          <p>High {w.today.max}° · low {w.today.min}°</p>
          <p>{w.today.rain}% chance of rain</p>
        </div>
      </div>
      <ol className="flex gap-1" aria-label="Next hours">
        {w.hours.slice(0, 7).map((h, i) => (
          <li key={h.time} className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl bg-white/10 py-2 text-xs text-dash-cream">
            <span className="text-dash-cream/70">{i === 0 ? "Now" : h.time.slice(0, 2)}</span>
            <WeatherIcon kind={h.kind} className="h-4 w-4" />
            <span className="font-semibold">{h.temp}°</span>
            <span className={cx("text-[10px]", h.rain >= 40 ? "text-dash-amber" : "text-dash-cream/60")}>{h.rain}%</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-dash-cream/70">Sunrise {w.today.sunrise} · sunset {w.today.sunset} · tomorrow {w.tomorrow.label.toLowerCase()}, {w.tomorrow.min}–{w.tomorrow.max}°</p>
    </div>
  );
}

function EventRow({ e, tz, past }: { e: CalEvent; tz: string; past: boolean }) {
  return (
    <li className={cx("grid grid-cols-[4.5rem_1fr] gap-3 py-2.5", past && "opacity-40")}>
      <span className="pt-0.5 text-sm tabular-nums text-dash-muted">{fmtTime(e.start, tz)}<span className="block text-xs text-dash-faint">{fmtTime(e.end, tz)}</span></span>
      <span className="min-w-0 border-l-2 border-dash-sky pl-3">
        <span className="block font-medium text-dash-text">{e.title}</span>
        {e.location && <span className="block truncate text-xs text-dash-faint">{e.location}</span>}
      </span>
    </li>
  );
}

export function eventsOn(live: Live | null, key: string) {
  return (live?.calendar.events ?? []).filter((e) => e.date === key);
}

/** Today's calendar, with a "now" line between what's done and what's next. */
export function Schedule({ live, tz }: { live: Live | null; tz: string }) {
  const key = todayKey(tz);
  const cal = live?.calendar;
  const todays = eventsOn(live, key);
  const allDay = todays.filter((e) => e.allDay);
  const timed = todays.filter((e) => !e.allDay);
  const now = Date.now();
  const nowIdx = timed.findIndex((e) => Date.parse(e.end) > now);
  const tomorrow = eventsOn(live, addDays(key, 1)).filter((e) => !e.allDay)[0];
  const h = hourNow(tz);
  const nowLabel = `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

  return (
    <Card id="w-schedule" title="Schedule" subtitle={cal?.configured ? "From Google Calendar" : undefined}>
      {!live ? (
        <p className="text-sm text-dash-faint">Loading your calendar…</p>
      ) : !cal?.configured ? (
        <div className="rounded-2xl bg-black p-4 text-sm leading-relaxed text-dash-muted">
          <p className="font-medium text-dash-text">Connect Google Calendar to see your day here.</p>
          <p className="mt-2">In Google Calendar, open Settings, pick a calendar, then copy <span className="text-dash-text">Secret address in iCal format</span> under Integrate calendar. Add it in Vercel as <code className="text-dash-amber">DASH_CALENDAR_ICS_URLS</code> (comma-separate several) and redeploy.</p>
        </div>
      ) : (
        <>
          {cal.error && <p className="text-xs text-dash-amber">{cal.error}</p>}
          {allDay.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {allDay.map((e) => <li key={e.id} className="rounded-full bg-dash-sky/15 px-3 py-1 text-xs font-medium text-dash-text">{e.title}</li>)}
            </ul>
          )}
          {timed.length === 0 ? (
            <p className="text-sm text-dash-muted">Nothing scheduled today. Protect it.</p>
          ) : (
            <ol className="-my-1 divide-y divide-white/5">
              {timed.map((e, i) => (
                <React.Fragment key={e.id}>
                  {i === nowIdx && Date.parse(e.start) > now && (
                    <li aria-label={`Now, ${nowLabel}`} className="flex items-center gap-2 py-1.5">
                      <span className="h-2 w-2 rounded-full bg-dash-amber" />
                      <span className="text-xs font-semibold tabular-nums text-dash-amber">{nowLabel}</span>
                      <span className="h-px flex-1 bg-dash-amber/50" />
                    </li>
                  )}
                  <EventRow e={e} tz={tz} past={Date.parse(e.end) <= now} />
                </React.Fragment>
              ))}
            </ol>
          )}
          {tomorrow && <p className="text-xs text-dash-faint">Tomorrow starts with {tomorrow.title} at {fmtTime(tomorrow.start, tz)}.</p>}
        </>
      )}
    </Card>
  );
}
