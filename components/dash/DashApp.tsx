import React, { useEffect, useState } from "react";
import type { DashData, WidgetId } from "../../lib/dash/types";
import { Updater, useDash } from "../../lib/dash/store";
import { useLive } from "../../lib/dash/useLive";
import type { Live } from "../../lib/dash/live";
import {
  didWorkout, goalCurrent, goalProgress, sleepStatus, sugarStreak, tasksOn, today, waterTotal, workoutsThisWeek,
} from "../../lib/dash/derive";
import { hourNow, todayKey } from "../../lib/dash/time";
import { TodayTasks, WIDGETS } from "./widgets";
import { MastheadWeather, Schedule, eventsOn, fmtTime } from "./live-ui";
import { HabitsView, ListsView, NotesView, SettingsView, WeekView } from "./views";
import { CreatorView, GoalsView, TrendsView } from "./views2";
import { cx } from "./ui";

const VIEWS = [
  { id: "today", label: "Today" },
  { id: "week", label: "Week" },
  { id: "goals", label: "Goals" },
  { id: "trends", label: "Trends" },
  { id: "creator", label: "Creator" },
  { id: "habits", label: "Habits" },
  { id: "notes", label: "Notes" },
  { id: "lists", label: "Lists" },
  { id: "settings", label: "Settings" },
] as const;
type ViewId = (typeof VIEWS)[number]["id"];

function greetingFor(d: DashData): string {
  if (d.settings.greeting.trim()) return d.settings.greeting.trim();
  const h = hourNow(d.settings.timezone);
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 22) return "Good evening";
  return "Good night";
}

function useClock(tz: string) {
  const [now, setNow] = useState<string>("--:--");
  useEffect(() => {
    const tick = () => setNow(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(new Date()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [tz]);
  return now;
}

type Pill = { text: string; done: boolean; target: string; label: string };
const TILTS = ["-2deg", "1.5deg", "-1deg", "2deg", "-1.5deg", "1deg", "-2.5deg"];

function pillsFor(d: DashData, live: Live | null): Pill[] {
  const day = today(d);
  const g = d.settings.goals;
  const out: Pill[] = [];
  const sl = sleepStatus(d);
  out.push(sl.hours === null
    ? { text: "Log sleep", done: false, target: "w-sleep", label: "Sleep not logged yet" }
    : { text: `${sl.hours} h sleep`, done: sl.status === "Done", target: "w-sleep", label: `Slept ${sl.hours} hours` });
  const w = waterTotal(day);
  out.push({ text: `${w}/${g.waterL} L water`, done: w >= g.waterL, target: "w-food", label: `${w} of ${g.waterL} litres of water` });
  const wk = workoutsThisWeek(d);
  out.push(didWorkout(day)
    ? { text: "Gym ✓", done: true, target: "w-move", label: "Worked out today" }
    : { text: `${wk}/${g.workoutsPerWeek} workouts`, done: wk >= g.workoutsPerWeek, target: "w-move", label: `${wk} of ${g.workoutsPerWeek} workouts this week` });
  const sugar = sugarStreak(d);
  out.push({ text: `${sugar}-day sugar-free`, done: day.sugarFree === true, target: "w-sugar", label: `${sugar} day sugar-free streak` });
  const tasks = tasksOn(d, day.date).filter((t) => !t.anytime);
  const open = tasks.filter((t) => !t.done).length;
  out.push({ text: open ? `${open} tasks left` : tasks.length ? "Tasks done" : "No tasks yet", done: tasks.length > 0 && open === 0, target: "w-tasks", label: `${open} of ${tasks.length} tasks open` });
  const next = eventsOn(live, day.date).find((e) => !e.allDay && Date.parse(e.end) > Date.now());
  if (next) out.push({ text: `${fmtTime(next.start, d.settings.timezone)} ${next.title}`, done: false, target: "w-schedule", label: `Next: ${next.title} at ${fmtTime(next.start, d.settings.timezone)}` });
  return out;
}

function Masthead({ d, live, clock }: { d: DashData; live: Live | null; clock: string }) {
  const key = todayKey(d.settings.timezone);
  const date = new Date(`${key}T00:00:00Z`);
  const weekday = date.toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long" });
  const dayMonth = date.toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long" });
  const name = d.settings.name.trim();
  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    el.querySelector<HTMLElement>("input, button, textarea")?.focus({ preventScroll: true });
  };
  return (
    <section aria-label="Today at a glance" className="relative overflow-hidden rounded-[28px] bg-dash-blue text-dash-cream">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-7 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10 lg:p-10">
        <div className="min-w-0">
          <p className="text-sm text-dash-cream/80">{greetingFor(d)}{name ? `, ${name}` : ""}. It&apos;s <span className="tabular-nums">{clock}</span> in {d.settings.city}.</p>
          <h1 className="mt-3 font-dash-display uppercase">
            <span className="block text-[clamp(64px,13vw,168px)] leading-[0.82]">{weekday}</span>
            <span className="mt-2 block text-[clamp(28px,5vw,60px)] leading-none text-dash-cream/80 sm:mt-3">{dayMonth}</span>
          </h1>
          <ul className="mt-7 flex flex-wrap gap-3 lg:mt-9">
            {pillsFor(d, live).map((p, i) => (
              <li key={p.target + p.text} className="pill-in" style={{ ["--r" as string]: TILTS[i % TILTS.length], ["--d" as string]: `${0.15 + i * 0.06}s` }}>
                <button type="button" onClick={() => jump(p.target)} aria-label={p.label}
                  style={{ transform: `rotate(${TILTS[i % TILTS.length]})` }}
                  className={cx(
                    "inline-flex max-w-[78vw] items-center gap-2 truncate rounded-full px-5 py-2.5 font-dash-display text-[clamp(17px,2.2vw,26px)] uppercase leading-none shadow-[0_10px_24px_rgba(0,10,60,0.3)] transition-transform duration-300 hover:-translate-y-1 hover:!rotate-0",
                    p.done ? "bg-dash-amber text-dash-ink" : "bg-dash-cream text-dash-navy",
                  )}>
                  {p.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t border-dash-cream/15 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-1">
          <MastheadWeather w={live?.weather ?? null} />
        </div>
      </div>
    </section>
  );
}

function GoalsStrip({ d, go }: { d: DashData; go: (v: ViewId) => void }) {
  if (!d.goals.length) return null;
  return (
    <section aria-labelledby="goals-strip" className="rounded-[28px] bg-dash-card p-5 ring-1 ring-white/5 sm:p-6">
      <div className="mb-5 flex items-end justify-between gap-3">
        <h2 id="goals-strip" className="font-dash-display text-2xl uppercase leading-none tracking-wide">Goals</h2>
        <button type="button" onClick={() => go("goals")} className="text-sm text-dash-muted underline-offset-4 hover:text-dash-text hover:underline">Open goals</button>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {d.goals.map((g) => {
          const p = goalProgress(d, g);
          return (
            <li key={g.id} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-dash-text">{g.title}</span>
                <span className="text-sm font-semibold text-dash-text">{Math.round(p * 100)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-dash-raised" role="progressbar" aria-label={g.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
                <div className={cx("h-full rounded-full", p >= 1 ? "bg-dash-amber" : "bg-dash-sky")} style={{ width: `${p * 100}%` }} />
              </div>
              <span className="text-xs text-dash-faint">
                {g.metric.target > 0 ? `${goalCurrent(d, g).toLocaleString()} of ${g.metric.target.toLocaleString()} ${g.metric.unit}` : `${g.milestones.filter((m) => m.done).length} of ${g.milestones.length} milestones`}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TodayView({ d, update, live, clock, go }: { d: DashData; update: Updater; live: Live | null; clock: string; go: (v: ViewId) => void }) {
  const body = d.settings.widgetOrder.filter((w): w is Exclude<WidgetId, "dump"> => w !== "dump");
  const Dump = WIDGETS.dump;
  return (
    <div className="flex flex-col gap-5">
      <Masthead d={d} live={live} clock={clock} />
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-5">
          <Schedule live={live} tz={d.settings.timezone} />
          <TodayTasks d={d} update={update} />
          <Dump d={d} update={update} />
        </div>
        <div className="grid content-start gap-5 sm:grid-cols-2 lg:col-span-7">
          {body.map((id) => {
            const W = WIDGETS[id];
            return <W key={id} d={d} update={update} />;
          })}
        </div>
      </div>
      <GoalsStrip d={d} go={go} />
    </div>
  );
}

export default function DashApp({ seed }: { seed: DashData }) {
  const { data, update, replace } = useDash(seed);
  const { live } = useLive();
  const [view, setView] = useState<ViewId>("today");
  const [, setTick] = useState(0);
  const clock = useClock(data?.settings.timezone ?? "Asia/Tokyo");

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as ViewId;
      setView(VIEWS.some((v) => v.id === h) ? h : "today");
    };
    read();
    window.addEventListener("hashchange", read);
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => { window.removeEventListener("hashchange", read); window.clearInterval(id); };
  }, []);

  const go = (v: ViewId) => {
    setView(v);
    history.replaceState(null, "", v === "today" ? window.location.pathname : `#${v}`);
    window.scrollTo({ top: 0 });
    document.getElementById("dash-main")?.focus({ preventScroll: true });
  };

  return (
    <div className="dash min-h-screen bg-dash-bg text-dash-text antialiased">
      <a href="#dash-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-dash-cream focus:px-3 focus:py-2 focus:text-dash-navy">Skip to content</a>

      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => go("today")} className="shrink-0 font-dash-display text-2xl uppercase leading-none tracking-wide">
            {data?.settings.name || "My"}<span className="text-dash-amber">.</span>
          </button>
          <nav aria-label="Dashboard" className="min-w-0 flex-1">
            <ul className="no-scrollbar flex gap-1 overflow-x-auto">
              {VIEWS.map((v) => (
                <li key={v.id} className="shrink-0">
                  <button type="button" onClick={() => go(v.id)} aria-current={view === v.id ? "page" : undefined}
                    className={cx(
                      "rounded-full px-3.5 py-1.5 text-sm font-medium transition",
                      view === v.id ? "bg-dash-cream text-dash-navy" : "text-dash-muted hover:bg-white/10 hover:text-dash-text",
                    )}>
                    {v.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <span className="hidden shrink-0 text-sm tabular-nums text-dash-muted sm:block" aria-label={`Time in ${data?.settings.city ?? "Tokyo"}`}>
            {data?.settings.city ?? "Tokyo"} {clock}
          </span>
        </div>
      </header>

      <main id="dash-main" tabIndex={-1} className="mx-auto max-w-[1400px] px-3 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6">
        {!data ? (
          <p className="text-sm text-dash-faint" role="status">Loading…</p>
        ) : view === "today" ? <TodayView d={data} update={update} live={live} clock={clock} go={go} />
          : view === "week" ? <WeekView d={data} update={update} live={live} />
          : view === "goals" ? <GoalsView d={data} update={update} />
          : view === "trends" ? <TrendsView d={data} />
          : view === "creator" ? <CreatorView d={data} update={update} live={live} />
          : view === "habits" ? <HabitsView d={data} update={update} />
          : view === "notes" ? <NotesView d={data} update={update} />
          : view === "lists" ? <ListsView d={data} update={update} />
          : <SettingsView d={data} update={update} replace={replace} seed={seed} />}
      </main>
    </div>
  );
}
