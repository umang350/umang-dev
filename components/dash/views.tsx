import React, { useRef, useState } from "react";
import type { DashData, Habit, HabitLink, Task } from "../../lib/dash/types";
import { WIDGET_LABELS } from "../../lib/dash/types";
import { Updater, exportJson, importJson, uid } from "../../lib/dash/store";
import { dayOf, didWorkout, habitDoneOn, habitStreak, tasksOn, waterTotal } from "../../lib/dash/derive";
import { addDays, formatShort, todayKey, weekKeys, weekStart } from "../../lib/dash/time";
import { AddRow, Btn, Card, Check, Field, StatusPill, ViewHeader, cx, inputClass } from "./ui";
import { BirthFields } from "./widgets";
import type { Live } from "../../lib/dash/live";
import { eventsOn, fmtTime } from "./live-ui";

type P = { d: DashData; update: Updater };

const patchTask = (update: Updater, id: string, p: Partial<Task>) =>
  update((x) => ({ ...x, tasks: x.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
const deleteTask = (update: Updater, id: string) => update((x) => ({ ...x, tasks: x.tasks.filter((t) => t.id !== id) }));

/** Editable list of short strings (week goals, joy prompts). */
function StringList({ items, onChange, addLabel }: { items: string[]; onChange: (v: string[]) => void; addLabel: string }) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {items.map((s, i) => (
          <li key={i} className="flex gap-2">
            <input className={inputClass} value={s} aria-label={`${addLabel} ${i + 1}`}
              onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))} />
            <Btn variant="ghost" aria-label={`Remove "${s}"`} onClick={() => onChange(items.filter((_, j) => j !== i))}>×</Btn>
          </li>
        ))}
      </ul>
      <AddRow placeholder={addLabel} label={addLabel} onAdd={(t) => onChange([...items, t])} />
    </div>
  );
}

/* ---------- This week ---------- */
export function WeekView({ d, update, live }: P & { live: Live | null }) {
  const todayK = todayKey(d.settings.timezone);
  const keys = weekKeys(todayK);
  const monday = weekStart(todayK);
  const anytime = d.tasks.filter((t) => t.anytime && t.date === monday);
  const setGoals = (weekGoals: string[]) => update((x) => ({ ...x, settings: { ...x.settings, weekGoals } }));
  return (
    <>
      <ViewHeader title="Week" sub={`${formatShort(keys[0]).day} to ${formatShort(keys[6]).day}`} />
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Week goals">
          <StringList items={d.settings.weekGoals} onChange={setGoals} addLabel="Add a week goal" />
        </Card>
        <Card title="Any time this week">
          <ul>
            {anytime.map((t) => (
              <li key={t.id} className="flex items-center gap-1">
                <div className="min-w-0 flex-1"><Check checked={t.done} label={t.text} onChange={(v) => patchTask(update, t.id, { done: v })} /></div>
                {!t.done && <Btn variant="ghost" small title="Do it today" aria-label={`Move "${t.text}" to today`} onClick={() => patchTask(update, t.id, { date: todayK, anytime: false, scope: "today" })}>Today</Btn>}
                <Btn variant="ghost" small aria-label={`Delete "${t.text}"`} onClick={() => deleteTask(update, t.id)}>×</Btn>
              </li>
            ))}
          </ul>
          {!anytime.length && <p className="text-sm text-dash-faint">Nothing floating. Good.</p>}
          <AddRow placeholder="Add something for this week" label="Add something for this week"
            onAdd={(text) => update((x) => ({ ...x, tasks: [...x.tasks, { id: uid("t"), text, date: monday, scope: "week", done: false, anytime: true }] }))} />
        </Card>
      </div>

      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {keys.map((k) => {
          const { dow, day } = formatShort(k);
          const tasks = tasksOn(d, k).filter((t) => !t.anytime);
          const habitsDone = d.habits.filter((h) => habitDoneOn(d, h, k)).length;
          const dd = dayOf(d, k);
          const isToday = k === todayK;
          const past = k < todayK;
          return (
            <li key={k} aria-current={isToday ? "date" : undefined}
              className={cx("flex flex-col gap-3 rounded-[24px] p-4", isToday ? "bg-dash-blue text-dash-cream" : "bg-dash-card ring-1 ring-white/5", past && "opacity-60")}>
              <div className="flex items-baseline justify-between">
                <h2 className="font-dash-display text-2xl uppercase leading-none">{dow}</h2>
                <span className={cx("text-xs", isToday ? "text-dash-cream/80" : "text-dash-faint")}>{day}</span>
              </div>
              {eventsOn(live, k).length > 0 && (
                <ul className="flex flex-col gap-1">
                  {eventsOn(live, k).map((e) => (
                    <li key={e.id} className={cx("truncate rounded-lg px-2 py-1 text-xs", isToday ? "bg-white/15" : "bg-dash-sky/15 text-dash-text")}>
                      <span className="tabular-nums opacity-80">{e.allDay ? "All day" : fmtTime(e.start, d.settings.timezone)}</span> {e.title}
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-1" aria-label={`${habitsDone} of ${d.habits.length} habits`} role="img">
                {d.habits.map((h) => (
                  <span key={h.id} title={h.name} className={cx("h-2 w-2 rounded-full", habitDoneOn(d, h, k) ? "bg-dash-accent" : "bg-dash-raised")} />
                ))}
              </div>
              <p className={cx("text-xs", isToday ? "text-dash-cream/80" : "text-dash-faint")}>
                {waterTotal(dd) ? `${waterTotal(dd)} L` : "– L"} · {didWorkout(dd) ? "workout ✓" : "no workout"}
              </p>
              <ul className="flex flex-col">
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-center">
                    <div className="min-w-0 flex-1"><Check checked={t.done} label={t.text} onChange={(v) => patchTask(update, t.id, { done: v })} /></div>
                    <Btn variant="ghost" small aria-label={`Delete "${t.text}"`} onClick={() => deleteTask(update, t.id)}>×</Btn>
                  </li>
                ))}
              </ul>
              {!past && (
                <AddRow placeholder="Add" label={`Add a task for ${dow}`} button="+"
                  onAdd={(text) => update((x) => ({ ...x, tasks: [...x.tasks, { id: uid("t"), text, date: k, scope: isToday ? "today" : "week", done: false }] }))} />
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/* ---------- Notes ---------- */
export function NotesView({ d, update }: P) {
  const notes = [...d.notes].sort((a, b) => b.updatedAt - a.updatedAt);
  const [openId, setOpenId] = useState<string | null>(notes[0]?.id ?? null);
  const open = d.notes.find((n) => n.id === openId) ?? null;
  const edit = (p: { title?: string; body?: string }) =>
    update((x) => ({ ...x, notes: x.notes.map((n) => (n.id === openId ? { ...n, ...p, updatedAt: Date.now() } : n)) }));
  const create = () => {
    const id = uid("n");
    update((x) => ({ ...x, notes: [{ id, title: "", body: "", updatedAt: Date.now() }, ...x.notes] }));
    setOpenId(id);
    setTimeout(() => document.getElementById("note-title")?.focus(), 0);
  };
  return (
    <>
      <ViewHeader title="Notes" sub="Stored in this browser only."><Btn variant="primary" onClick={create}>New note</Btn></ViewHeader>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <nav aria-label="Notes" className="flex flex-col gap-1">
          {notes.map((n) => (
            <button key={n.id} type="button" onClick={() => setOpenId(n.id)} aria-current={n.id === openId ? "true" : undefined}
              className={cx("rounded-xl px-3 py-2.5 text-left transition", n.id === openId ? "bg-dash-raised" : "hover:bg-dash-card")}>
              <span className="block truncate text-sm font-medium text-dash-text">{n.title || "Untitled"}</span>
              <span className="block truncate text-xs text-dash-faint">{n.body.split("\n")[0] || "Empty"}</span>
            </button>
          ))}
          {!notes.length && <p className="px-3 text-sm text-dash-faint">No notes yet.</p>}
        </nav>
        {open ? (
          <section className="flex flex-col gap-3 rounded-[28px] bg-dash-card p-5 ring-1 ring-white/5 sm:p-6" aria-label="Note editor">
            <input id="note-title" className={cx(inputClass, "border-transparent bg-transparent px-0 text-xl font-semibold")} placeholder="Title"
              aria-label="Note title" value={open.title} onChange={(e) => edit({ title: e.target.value })} />
            <textarea rows={14} className={cx(inputClass, "leading-relaxed")} aria-label="Note" placeholder="Write…"
              value={open.body} onChange={(e) => edit({ body: e.target.value })} />
            <div className="flex items-center justify-between">
              <span className="text-xs text-dash-faint">{open.updatedAt ? `Saved ${new Date(open.updatedAt).toLocaleString("en-GB", { timeZone: d.settings.timezone, dateStyle: "medium", timeStyle: "short" })}` : "Saved"}</span>
              <Btn variant="danger" small onClick={() => {
                if (!window.confirm(`Delete "${open.title || "Untitled"}"?`)) return;
                update((x) => ({ ...x, notes: x.notes.filter((n) => n.id !== open.id) }));
                setOpenId(notes.find((n) => n.id !== open.id)?.id ?? null);
              }}>Delete</Btn>
            </div>
          </section>
        ) : <p className="text-sm text-dash-faint">Pick a note or make a new one.</p>}
      </div>
    </>
  );
}

/* ---------- Habits ---------- */
const LINK_LABEL: Record<HabitLink, string> = {
  none: "Tick by hand", workout: "From Move: Gym or Quick workout", stretch: "From Move: Stretch",
  water: "From Food & water: goal reached", sugar: "From Sugar-free", phone: "From Sleep: phone away",
};

export function HabitsView({ d, update }: P) {
  const todayK = todayKey(d.settings.timezone);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(todayK, i - 6));
  const toggle = (h: Habit, k: string) => update((x) => {
    const day = dayOf(x, k);
    const has = day.habitsDone.includes(h.id);
    return { ...x, days: { ...x.days, [k]: { ...day, habitsDone: has ? day.habitsDone.filter((i) => i !== h.id) : [...day.habitsDone, h.id] } } };
  });
  return (
    <>
      <ViewHeader title="Habits" sub="Last 7 days. Linked habits tick themselves from your widgets; tap any dot to mark it by hand." />
      <ul className="flex flex-col gap-3">
        {d.habits.map((h) => {
          const s = habitStreak(d, h);
          return (
            <li key={h.id} className="flex flex-col gap-3 rounded-[24px] bg-dash-card p-5 ring-1 ring-white/5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-dash-display text-xl uppercase leading-none tracking-wide text-dash-text">{h.name}</h2>
                <p className="mt-1.5 text-xs text-dash-faint">{LINK_LABEL[h.link]}. <span className={s ? "font-semibold text-dash-amber" : ""}>{s}-day streak</span></p>
              </div>
              <ol className="flex gap-2">
                {last7.map((k) => {
                  const done = habitDoneOn(d, h, k);
                  const manual = dayOf(d, k).habitsDone.includes(h.id);
                  const { dow, day } = formatShort(k);
                  const auto = done && !manual;
                  return (
                    <li key={k} className="flex flex-col items-center gap-1">
                      <button type="button" onClick={() => toggle(h, k)} aria-pressed={done}
                        aria-label={`${h.name}, ${dow} ${day}: ${done ? (auto ? "done, logged from widget" : "done") : "not done"}`}
                        className={cx("h-8 w-8 rounded-full border transition active:scale-90",
                          done ? "border-dash-amber bg-dash-amber" : "border-dash-line bg-dash-raised hover:border-dash-muted",
                          k === todayK && "ring-2 ring-dash-cream/40 ring-offset-2 ring-offset-dash-card")} />
                      <span className="text-[10px] text-dash-faint">{dow.slice(0, 2)}</span>
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ul>
      {!d.habits.length && <p className="text-sm text-dash-faint">No habits. Add some in Edit.</p>}
    </>
  );
}

/* ---------- Edit ---------- */
function EditSections({ d, update }: P) {
  const s = d.settings;
  const setS = (p: Partial<typeof s>) => update((x) => ({ ...x, settings: { ...x.settings, ...p } }));
  const setGoal = (k: keyof typeof s.goals, v: string) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return;
    update((x) => ({ ...x, settings: { ...x.settings, goals: { ...x.settings.goals, [k]: n } } }));
  };
  const move = (i: number, dir: -1 | 1) => {
    const order = [...s.widgetOrder];
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setS({ widgetOrder: order });
  };
  const goalFields: { k: keyof typeof s.goals; label: string; step: number }[] = [
    { k: "sleepMin", label: "Sleep, minimum hours", step: 0.5 },
    { k: "sleepMax", label: "Sleep, maximum hours", step: 0.5 },
    { k: "waterL", label: "Water, litres a day", step: 0.25 },
    { k: "glassL", label: "One glass, litres", step: 0.05 },
    { k: "bottleL", label: "One bottle, litres", step: 0.05 },
    { k: "workoutsPerWeek", label: "Workouts a week", step: 1 },
    { k: "steps", label: "Steps a day", step: 500 },
  ];
  const setHabits = (habits: Habit[]) => update((x) => ({ ...x, habits }));
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Name & greeting">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name"><input className={inputClass} value={s.name} onChange={(e) => setS({ name: e.target.value })} /></Field>
            <Field label="Greeting" hint="Empty = by time of day"><input className={inputClass} value={s.greeting} placeholder="Good morning" onChange={(e) => setS({ greeting: e.target.value })} /></Field>
          </div>
        </Card>

        <Card title="Goals">
          <div className="grid grid-cols-2 gap-3">
            {goalFields.map((f) => (
              <Field key={f.k} label={f.label}>
                <input type="number" inputMode="decimal" min={0} step={f.step} className={inputClass} value={s.goals[f.k]} onChange={(e) => setGoal(f.k, e.target.value)} />
              </Field>
            ))}
          </div>
        </Card>

        <Card title="Widget order" subtitle="Order on the Today view">
          <ol className="flex flex-col gap-1.5">
            {s.widgetOrder.map((w, i) => (
              <li key={w} className="flex items-center gap-2 rounded-xl bg-dash-bg/60 px-3 py-1.5">
                <span className="w-5 text-xs tabular-nums text-dash-faint">{i + 1}</span>
                <span className="flex-1 text-sm text-dash-text">{WIDGET_LABELS[w]}</span>
                <Btn variant="ghost" small disabled={i === 0} aria-label={`Move ${WIDGET_LABELS[w]} up`} onClick={() => move(i, -1)}>↑</Btn>
                <Btn variant="ghost" small disabled={i === s.widgetOrder.length - 1} aria-label={`Move ${WIDGET_LABELS[w]} down`} onClick={() => move(i, 1)}>↓</Btn>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="Habits">
          <ul className="flex flex-col gap-2">
            {d.habits.map((h, i) => (
              <li key={h.id} className="flex flex-col gap-2 rounded-xl bg-dash-bg/60 p-2.5 sm:flex-row">
                <input className={inputClass} value={h.name} aria-label={`Habit ${i + 1} name`}
                  onChange={(e) => setHabits(d.habits.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)))} />
                <div className="flex gap-2">
                  <select className={cx(inputClass, "sm:w-44")} value={h.link} aria-label={`How "${h.name}" is ticked`}
                    onChange={(e) => setHabits(d.habits.map((x) => (x.id === h.id ? { ...x, link: e.target.value as HabitLink } : x)))}>
                    {(Object.keys(LINK_LABEL) as HabitLink[]).map((k) => <option key={k} value={k}>{LINK_LABEL[k]}</option>)}
                  </select>
                  <Btn variant="ghost" aria-label={`Remove habit "${h.name}"`} onClick={() => {
                    if (window.confirm(`Remove "${h.name}"? Its history stays in your data.`)) setHabits(d.habits.filter((x) => x.id !== h.id));
                  }}>×</Btn>
                </div>
              </li>
            ))}
          </ul>
          <AddRow placeholder="Add a habit" label="Add a habit" onAdd={(name) => setHabits([...d.habits, { id: uid("h"), name, link: "none" }])} />
        </Card>

        <Card title="Joy prompts" subtitle="One is picked for each day">
          <StringList items={s.joyPrompts} onChange={(joyPrompts) => setS({ joyPrompts })} addLabel="Add a joy prompt" />
        </Card>

        <Card title="Week goals">
          <StringList items={s.weekGoals} onChange={(weekGoals) => setS({ weekGoals })} addLabel="Add a week goal" />
        </Card>
      </div>
    </>
  );
}

/* ---------- Lists ---------- */
export function ListsView({ d, update }: P) {
  const setList = (id: string, fn: (l: DashData["lists"][number]) => DashData["lists"][number]) =>
    update((x) => ({ ...x, lists: x.lists.map((l) => (l.id === id ? fn(l) : l)) }));
  return (
    <>
      <ViewHeader title="Lists" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {d.lists.map((l) => {
          const checked = l.items.filter((i) => i.done).length;
          return (
            <section key={l.id} aria-label={l.name} className="flex flex-col gap-3 rounded-[28px] bg-dash-card p-5 ring-1 ring-white/5 sm:p-6">
              <header className="flex items-center gap-2">
                <input className={cx(inputClass, "border-transparent bg-transparent px-0 font-dash-display text-2xl uppercase tracking-wide")} value={l.name} aria-label="List name"
                  onChange={(e) => setList(l.id, (x) => ({ ...x, name: e.target.value }))} />
                <span className="shrink-0 text-xs tabular-nums text-dash-faint">{checked}/{l.items.length}</span>
              </header>
              <ul className="flex flex-col">
                {l.items.map((it) => (
                  <li key={it.id} className="flex items-center gap-1">
                    <div className="min-w-0 flex-1">
                      <Check checked={it.done} label={it.text} onChange={(v) => setList(l.id, (x) => ({ ...x, items: x.items.map((i) => (i.id === it.id ? { ...i, done: v } : i)) }))} />
                    </div>
                    <Btn variant="ghost" small aria-label={`Delete "${it.text}"`} onClick={() => setList(l.id, (x) => ({ ...x, items: x.items.filter((i) => i.id !== it.id) }))}>×</Btn>
                  </li>
                ))}
              </ul>
              {!l.items.length && <p className="text-sm text-dash-faint">Empty.</p>}
              <AddRow placeholder="Add an item" label={`Add to ${l.name}`} onAdd={(text) => setList(l.id, (x) => ({ ...x, items: [...x.items, { id: uid("i"), text, done: false }] }))} />
              <div className="flex justify-between">
                <Btn variant="ghost" small disabled={!checked} onClick={() => setList(l.id, (x) => ({ ...x, items: x.items.filter((i) => !i.done) }))}>Clear checked</Btn>
                <Btn variant="ghost" small onClick={() => {
                  if (window.confirm(`Delete the list "${l.name}" and its ${l.items.length} items?`)) update((x) => ({ ...x, lists: x.lists.filter((v) => v.id !== l.id) }));
                }}>Delete list</Btn>
              </div>
            </section>
          );
        })}
        <section className="flex flex-col justify-center gap-3 rounded-[28px] border border-dashed border-dash-line p-6">
          <h2 className="text-sm font-medium text-dash-muted">New list</h2>
          <AddRow placeholder="List name" label="New list name" button="Create"
            onAdd={(name) => update((x) => ({ ...x, lists: [...x.lists, { id: uid("l"), name, items: [] }] }))} />
        </section>
      </div>
    </>
  );
}

/* ---------- Me ---------- */
const TIMEZONES = ["Asia/Tokyo", "Asia/Kolkata", "Asia/Singapore", "Europe/London", "America/New_York", "America/Los_Angeles"];

function MeSections({ d, update, replace, seed }: P & { replace: (d: DashData) => void; seed: DashData }) {
  const s = d.settings;
  const setS = (p: Partial<typeof s>) => update((x) => ({ ...x, settings: { ...x.settings, ...p } }));
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const doExport = () => {
    const blob = new Blob([exportJson(d)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dash-backup-${todayKey(s.timezone)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg("Backup downloaded.");
  };

  const doImport = async (file: File) => {
    try {
      const next = importJson(await file.text(), seed);
      if (!window.confirm("Replace everything on this device with the backup?")) return;
      replace(next);
      setMsg("Backup restored.");
    } catch (e: any) {
      setMsg(e?.message?.startsWith("This file") ? e.message : "Couldn't read that file. Pick a JSON backup exported from here.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Profile">
          <div className="grid grid-cols-2 gap-3">
            <Field label="City"><input className={inputClass} value={s.city} onChange={(e) => setS({ city: e.target.value })} /></Field>
            <Field label="Timezone" hint="Days roll over at midnight here.">
              <select className={inputClass} value={s.timezone} onChange={(e) => setS({ timezone: e.target.value })}>
                {(TIMEZONES.includes(s.timezone) ? TIMEZONES : [s.timezone, ...TIMEZONES]).map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
          </div>
        </Card>

        <Card title="Stars" goal="For fun. Not advice on health, money or love.">
          <BirthFields d={d} update={update} />
        </Card>

        <Card title="My data" subtitle="Everything is stored in this browser only. Nothing is sent anywhere." wide>
          <div className="flex flex-wrap gap-2">
            <Btn variant="primary" onClick={doExport}>Export JSON</Btn>
            <Btn onClick={() => fileRef.current?.click()}>Import JSON</Btn>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); }} />
            <Btn variant="danger" onClick={() => {
              if (!window.confirm("Reset the dashboard? This deletes everything on this device. Export a backup first if you want to keep it.")) return;
              replace(seed);
              setMsg("Reset to a fresh start.");
            }}>Reset all data</Btn>
          </div>
          <p role="status" className="text-sm text-dash-muted empty:hidden">{msg}</p>
          <p className="text-xs text-dash-faint">Using the dashboard on another device? Export here, then import there.</p>
        </Card>

        <Card title="Session">
          <form method="post" action="/api/dash/logout">
            <Btn type="submit">Sign out</Btn>
          </form>
        </Card>
      </div>
    </>
  );
}

/* ---------- Settings (profile, goals, order, habits, prompts, data) ---------- */
export function SettingsView(props: P & { replace: (d: DashData) => void; seed: DashData }) {
  return (
    <>
      <ViewHeader title="Settings" sub="Changes save as you type. Everything lives in this browser; export a backup now and then." />
      <EditSections d={props.d} update={props.update} />
      <MeSections {...props} />
    </>
  );
}
