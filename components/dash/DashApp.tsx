import React, { useEffect, useState } from "react";
import type { DashData } from "../../lib/dash/types";
import { useDash } from "../../lib/dash/store";
import { formatLong, hourNow, todayKey } from "../../lib/dash/time";
import { TodayTasks, WIDGETS, widgetStatus } from "./widgets";
import { CoachesView, EditView, HabitsView, ListsView, MeView, NotesView, WeekView } from "./views";
import { cx } from "./ui";

const VIEWS = [
  { id: "today", label: "Today", icon: "M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" },
  { id: "week", label: "This week", icon: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4" },
  { id: "notes", label: "Notes", icon: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5" },
  { id: "habits", label: "Habits", icon: "M5 12l4 4L19 6" },
  { id: "coaches", label: "Coaches", icon: "M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8 9.5 8z" },
  { id: "edit", label: "Edit", icon: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" },
  { id: "lists", label: "Lists", icon: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" },
  { id: "me", label: "Me", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0" },
] as const;
type ViewId = (typeof VIEWS)[number]["id"];

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function greetingFor(d: DashData): string {
  if (d.settings.greeting.trim()) return d.settings.greeting.trim();
  const h = hourNow(d.settings.timezone);
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 22) return "Good evening";
  return "Good night";
}

function TodayView({ d, update }: { d: DashData; update: ReturnType<typeof useDash>["update"] }) {
  const order = d.settings.widgetOrder;
  const done = order.filter((w) => widgetStatus(d, w) === "Done").length;
  const name = d.settings.name.trim();
  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-dash-muted">{formatLong(todayKey(d.settings.timezone))} · {d.settings.city}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-dash-text sm:text-4xl">
          {greetingFor(d)}{name ? `, ${name}` : ""}.
        </h1>
        <p className="mt-2 text-sm text-dash-muted">
          <span className="text-dash-accent">{done} of {order.length}</span> done today.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <TodayTasks d={d} update={update} />
        {order.map((id) => {
          const W = WIDGETS[id];
          return <W key={id} d={d} update={update} />;
        })}
      </div>
    </>
  );
}

export default function DashApp({ seed }: { seed: DashData }) {
  const { data, update, replace } = useDash(seed);
  const [view, setView] = useState<ViewId>("today");
  const [, setTick] = useState(0);

  // Keep the view in the URL hash so a reload stays put.
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as ViewId;
      setView(VIEWS.some((v) => v.id === h) ? h : "today");
    };
    read();
    window.addEventListener("hashchange", read);
    // Time-based text (greeting, coach tips) refreshes every minute.
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => { window.removeEventListener("hashchange", read); window.clearInterval(id); };
  }, []);

  const go = (v: ViewId) => {
    setView(v);
    history.replaceState(null, "", v === "today" ? window.location.pathname : `#${v}`);
    window.scrollTo({ top: 0 });
    document.getElementById("dash-main")?.focus({ preventScroll: true });
  };

  const nav = (mobile: boolean) => (
    <ul className={mobile ? "flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none]" : "flex flex-col gap-0.5"}>
      {VIEWS.map((v) => (
        <li key={v.id} className="shrink-0">
          <button type="button" onClick={() => go(v.id)} aria-current={view === v.id ? "page" : undefined}
            className={cx(
              "flex w-full items-center gap-3 rounded-xl text-sm transition",
              mobile ? "px-3 py-2" : "px-3 py-2.5",
              view === v.id ? "bg-dash-raised text-dash-text" : "text-dash-muted hover:bg-dash-card hover:text-dash-text",
            )}>
            <span className={view === v.id ? "text-dash-accent" : ""}><Icon d={v.icon} /></span>
            {v.label}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="dash min-h-screen bg-dash-bg text-dash-text antialiased">
      <a href="#dash-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-dash-raised focus:px-3 focus:py-2">Skip to content</a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-dash-line/60 bg-dash-side px-3 py-6 md:flex">
        <p className="mb-6 px-3 text-sm font-semibold tracking-tight text-dash-text">
          {data?.settings.name || "My"} <span className="font-normal text-dash-faint">planner</span>
        </p>
        <nav aria-label="Dashboard">{nav(false)}</nav>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 border-b border-dash-line/60 bg-dash-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
        <p className="px-5 pb-2 pt-3 text-sm font-semibold text-dash-text">{data?.settings.name || "My"} <span className="font-normal text-dash-faint">planner</span></p>
        <nav aria-label="Dashboard">{nav(true)}</nav>
      </header>

      <main id="dash-main" tabIndex={-1} className="px-4 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 md:ml-60 md:px-10 md:pt-10">
        <div className="mx-auto max-w-6xl">
          {!data ? (
            <p className="text-sm text-dash-faint" role="status">Loading…</p>
          ) : view === "today" ? <TodayView d={data} update={update} />
            : view === "week" ? <WeekView d={data} update={update} />
            : view === "notes" ? <NotesView d={data} update={update} />
            : view === "habits" ? <HabitsView d={data} update={update} />
            : view === "coaches" ? <CoachesView d={data} />
            : view === "edit" ? <EditView d={data} update={update} />
            : view === "lists" ? <ListsView d={data} update={update} />
            : <MeView d={data} update={update} replace={replace} seed={seed} />}
        </div>
      </main>
    </div>
  );
}
