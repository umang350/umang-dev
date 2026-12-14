import React, { useState } from "react";
import type { Activity, DashData, Status, WidgetId } from "../../lib/dash/types";
import { Updater, uid, updateToday } from "../../lib/dash/store";
import {
  MEDALS, didWorkout, joyIndexFor, moveStatus, nextMedal, round2, sleepStatus, sugarStatus,
  sugarStreak, supplementStatus, tasksOn, today, waterStatus, waterTotal, dayOf,
} from "../../lib/dash/derive";
import { addDays, formatShort, todayKey, weekKeys, weekStart } from "../../lib/dash/time";
import { Bucket, DumpItem, parseDoctorNote, sortBrainDump } from "../../lib/dash/brain";
import { dailyReading } from "../../lib/dash/stars";
import { coachCards, CoachId } from "../../lib/dash/coaches";
import { AddRow, Btn, Card, Check, CoachNote, Field, Progress, cx, inputClass } from "./ui";

const coach = (d: DashData, id: CoachId) => coachCards(d).find((c) => c.id === id)!;

type P = { d: DashData; update: Updater };

/* ---------- 1. Sleep ---------- */
function SleepWidget({ d, update }: P) {
  const day = today(d);
  const g = d.settings.goals;
  const { hours, status } = sleepStatus(d);
  const set = (patch: Partial<typeof day>) => update((x) => updateToday(x, (t) => ({ ...t, ...patch })));
  return (
    <Card id="w-sleep" title="Sleep" status={status} goal={`Goal: ${g.sleepMin} to ${g.sleepMax} hours`}>
      <p className="text-[44px] font-semibold leading-none tracking-tight text-dash-text">
        {hours === null ? <span className="text-dash-faint">– h</span> : `${hours} h`}
      </p>
      <Progress value={hours ? hours / g.sleepMin : 0} label="Sleep against goal" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bedtime"><input type="time" className={inputClass} value={day.bedtime} onChange={(e) => set({ bedtime: e.target.value })} /></Field>
        <Field label="Woke up"><input type="time" className={inputClass} value={day.wake} onChange={(e) => set({ wake: e.target.value })} /></Field>
      </div>
      <Btn pressed={day.phoneAway} onClick={() => set({ phoneAway: !day.phoneAway })} className="justify-start">
        {day.phoneAway ? "✓ " : ""}Phone away 30 min before bed
      </Btn>
      <CoachNote name="Sleep coach">{coach(d, "sleep").tip}</CoachNote>
    </Card>
  );
}

/* ---------- 2. Food & water ---------- */
function FoodWidget({ d, update }: P) {
  const day = today(d);
  const g = d.settings.goals;
  const total = waterTotal(day);
  const glasses = Math.round(total / g.glassL);
  const goalGlasses = Math.max(1, Math.round(g.waterL / g.glassL));
  const add = (l: number) => update((x) => updateToday(x, (t) => ({ ...t, water: [...t.water, l] })));
  return (
    <Card id="w-food" title="Food & water" status={waterStatus(d)} goal={`Goal: ${g.waterL} L of water`}>
      <div className="flex items-baseline gap-3">
        <p className="text-[44px] font-semibold leading-none tracking-tight text-dash-text">{total} L</p>
        <p className="text-sm text-dash-muted">{glasses} {glasses === 1 ? "glass" : "glasses"}</p>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-hidden>
        {Array.from({ length: Math.max(goalGlasses, glasses) }, (_, i) => (
          <span key={i} className={cx("h-3 w-3 rounded-full transition", i < glasses ? "bg-dash-accent" : "bg-dash-raised")} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Btn onClick={() => add(g.glassL)}>+ Glass</Btn>
        <Btn onClick={() => add(g.bottleL)}>+ Bottle</Btn>
        <Btn variant="ghost" disabled={day.water.length === 0}
          onClick={() => update((x) => updateToday(x, (t) => ({ ...t, water: t.water.slice(0, -1) })))}>Undo</Btn>
      </div>
      <p className="-mt-2 text-xs text-dash-faint">Glass {g.glassL} L · Bottle {g.bottleL} L</p>
      <Field label="Meals today (vegetarian / vegan)">
        <textarea rows={3} className={inputClass} placeholder="Breakfast: natto rice and miso soup…" value={day.meals}
          onChange={(e) => { const meals = e.target.value; update((x) => updateToday(x, (t) => ({ ...t, meals }))); }} />
      </Field>
      <CoachNote name="Food coach">{coach(d, "food").tip}</CoachNote>
    </Card>
  );
}

/* ---------- 3. Move my body ---------- */
const ACTIONS: { id: Activity; label: string }[] = [
  { id: "gym", label: "Gym" },
  { id: "stretch", label: "Stretch 10 min" },
  { id: "quick", label: "Quick workout" },
  { id: "walk", label: "Walk route" },
];

function MoveWidget({ d, update }: P) {
  const day = today(d);
  const g = d.settings.goals;
  const week = weekKeys(day.date);
  const count = week.filter((k) => didWorkout(dayOf(d, k))).length;
  const toggle = (a: Activity) => update((x) => updateToday(x, (t) => ({
    ...t, activities: t.activities.includes(a) ? t.activities.filter((v) => v !== a) : [...t.activities, a],
  })));
  const setSteps = (n: number) => update((x) => updateToday(x, (t) => ({ ...t, steps: Math.max(0, Math.round(n) || 0) })));
  return (
    <Card id="w-move" title="Move my body" status={moveStatus(d)}
      goal={`Goal: ${g.workoutsPerWeek} workouts a week · ${g.steps.toLocaleString()} steps a day`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[44px] font-semibold leading-none tracking-tight text-dash-text">{count}<span className="text-lg text-dash-faint">/{g.workoutsPerWeek}</span></p>
        <ol className="flex gap-1.5" aria-label="Workouts this week">
          {week.map((k) => {
            const done = didWorkout(dayOf(d, k));
            const { dow } = formatShort(k);
            return (
              <li key={k} className="flex flex-col items-center gap-1">
                <span className={cx("h-3 w-3 rounded-full", done ? "bg-dash-accent" : "bg-dash-raised", k === day.date && !done && "ring-1 ring-dash-muted")} />
                <span className="text-[10px] text-dash-faint">{dow[0]}</span>
                <span className="sr-only">{dow}: {done ? "workout" : "no workout"}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ACTIONS.map((a) => (
          <Btn key={a.id} pressed={day.activities.includes(a.id)} onClick={() => toggle(a.id)}>
            {day.activities.includes(a.id) ? "✓ " : ""}{a.label}
          </Btn>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-end gap-2">
          <Field label="Steps today" className="flex-1">
            <input type="number" inputMode="numeric" min={0} step={100} className={inputClass} value={day.steps || ""} placeholder="0"
              onChange={(e) => setSteps(Number(e.target.value))} />
          </Field>
          <Btn onClick={() => setSteps(day.steps + 1000)}>+1,000</Btn>
        </div>
        <Progress value={day.steps / g.steps} label="Steps against goal" />
      </div>
      <CoachNote name="Fitness coach">{coach(d, "fitness").tip}</CoachNote>
    </Card>
  );
}

/* ---------- 4. Supplements ---------- */
function SupplementsWidget({ d, update }: P) {
  const day = today(d);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const doneCount = day.supplementsDone.filter((id) => d.supplements.some((s) => s.id === id)).length;
  const toggle = (id: string, v: boolean) => update((x) => updateToday(x, (t) => ({
    ...t, supplementsDone: v ? [...t.supplementsDone, id] : t.supplementsDone.filter((s) => s !== id),
  })));
  const addItems = (items: { name: string; note: string }[]) => {
    const existing = new Set(d.supplements.map((s) => s.name.toLowerCase()));
    const fresh = items.filter((i) => !existing.has(i.name.toLowerCase()));
    if (fresh.length) update((x) => ({ ...x, supplements: [...x.supplements, ...fresh.map((i) => ({ id: uid("s"), ...i }))] }));
    return fresh;
  };
  return (
    <Card id="w-supplements" title="Supplements" status={supplementStatus(d)} goal={`${doneCount} of ${d.supplements.length} taken today`}>
      <ul className="flex flex-col">
        {d.supplements.map((s) => (
          <li key={s.id} className="group flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <Check checked={day.supplementsDone.includes(s.id)} onChange={(v) => toggle(s.id, v)} label={s.name}>
                {s.name}{s.note && <span className="text-xs text-dash-faint">{" · "}{s.note}</span>}
              </Check>
            </div>
            <Btn variant="ghost" small aria-label={`Remove ${s.name}`}
              onClick={() => update((x) => ({ ...x, supplements: x.supplements.filter((v) => v.id !== s.id) }))}>×</Btn>
          </li>
        ))}
        {d.supplements.length === 0 && <li className="text-sm text-dash-faint">Nothing on the list yet.</li>}
      </ul>
      <AddRow placeholder="Add a supplement" label="Add a supplement" onAdd={(t) => addItems([{ name: t, note: "" }])} />
      <details className="rounded-xl bg-dash-bg/60 px-3 py-2">
        <summary className="cursor-pointer py-1 text-sm text-dash-muted">Add from my doctor&apos;s note</summary>
        <div className="mt-2 flex flex-col gap-2">
          <textarea rows={4} className={inputClass} aria-label="Paste your doctor's note"
            placeholder={"Paste the note, one item per line:\nVitamin D3 1000 IU daily with lunch\nB12 1000 mcg every morning"}
            value={note} onChange={(e) => setNote(e.target.value)} />
          <Btn disabled={!note.trim()} onClick={() => {
            const parsed = parseDoctorNote(note);
            const added = addItems(parsed);
            setMsg(added.length ? `Added: ${added.map((a) => a.name).join(", ")}` : parsed.length ? "Those are already on the list." : "Couldn't find any items in that note.");
            if (added.length) setNote("");
          }}>Read note and add</Btn>
          <p role="status" className="text-xs text-dash-muted">{msg}</p>
        </div>
      </details>
    </Card>
  );
}

/* ---------- 5. Sugar-free streak ---------- */
function SugarWidget({ d, update }: P) {
  const day = today(d);
  const n = sugarStreak(d);
  const next = nextMedal(n);
  const set = (v: boolean | null) => update((x) => updateToday(x, (t) => ({ ...t, sugarFree: v })));
  return (
    <Card id="w-sugar" title="Sugar-free streak" status={sugarStatus(d)}
      goal={next ? `Next medal: ${next} days (${next - n} to go)` : "All medals earned. Keep it going."}>
      <p className="text-[44px] font-semibold leading-none tracking-tight text-dash-text">{n} <span className="text-lg font-normal text-dash-muted">{n === 1 ? "day" : "days"}</span></p>
      <ol className="flex gap-2" aria-label="Medals">
        {MEDALS.map((m) => (
          <li key={m} className={cx("flex h-11 w-11 flex-col items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition",
            n >= m ? "border-dash-accent bg-dash-accent/15 text-dash-accent" : "border-dash-line text-dash-faint")}>
            {m}<span className="sr-only"> days: {n >= m ? "earned" : "not yet"}</span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-2">
        <Btn pressed={day.sugarFree === true} onClick={() => set(day.sugarFree === true ? null : true)}>
          {day.sugarFree === true ? "✓ " : ""}No sugar today
        </Btn>
        <Btn variant="ghost" pressed={day.sugarFree === false} onClick={() => set(day.sugarFree === false ? null : false)}>Had sugar</Btn>
      </div>
    </Card>
  );
}

/* ---------- 6. New & joy ---------- */
function JoyWidget({ d, update }: P) {
  const day = today(d);
  const prompts = d.settings.joyPrompts;
  const i = joyIndexFor(d);
  const shuffle = () => {
    if (prompts.length < 2) return;
    let n = i;
    while (n === i) n = Math.floor(Math.random() * prompts.length);
    update((x) => updateToday(x, (t) => ({ ...t, joyIndex: n, joyDone: false })));
  };
  return (
    <Card id="w-joy" title="New & joy" status={day.joyDone ? "Done" : "Getting there"} goal="One small delight today">
      <p className="min-h-[3rem] text-lg leading-snug text-dash-text" aria-live="polite">
        {i >= 0 ? prompts[i] : "Add some joy prompts in Edit."}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Btn onClick={shuffle} disabled={prompts.length < 2}>Shuffle</Btn>
        <Btn pressed={day.joyDone} disabled={i < 0}
          onClick={() => update((x) => updateToday(x, (t) => ({ ...t, joyIndex: i, joyDone: !t.joyDone })))}>
          {day.joyDone ? "✓ Did it" : "Did it"}
        </Btn>
      </div>
    </Card>
  );
}

/* ---------- 7. Your stars ---------- */
export function BirthFields({ d, update }: P) {
  const b = d.settings.birth;
  const set = (patch: Partial<typeof b>) => update((x) => ({ ...x, settings: { ...x.settings, birth: { ...x.settings.birth, ...patch } } }));
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Birth date"><input type="date" className={inputClass} value={b.date} onChange={(e) => set({ date: e.target.value })} /></Field>
      <Field label="Birth time"><input type="time" className={inputClass} value={b.time} onChange={(e) => set({ time: e.target.value })} /></Field>
      <Field label="Birth city" className="col-span-2"><input className={inputClass} value={b.city} placeholder="City" onChange={(e) => set({ city: e.target.value })} /></Field>
    </div>
  );
}

function StarsWidget({ d, update }: P) {
  const reading = dailyReading(d.settings.birth.date, todayKey(d.settings.timezone));
  const [editing, setEditing] = useState(false);
  return (
    <Card id="w-stars" title="Your stars" status={reading ? "Done" : "Getting there"} goal="For fun. Not advice on health, money or love.">
      {reading && !editing ? (
        <>
          <div className="flex items-center gap-3">
            <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-dash-raised text-2xl text-dash-accent">{reading.sign.symbol}</span>
            <div>
              <p className="font-semibold text-dash-text">{reading.sign.name}</p>
              <p className="text-xs text-dash-faint">{reading.sign.element} sign{d.settings.birth.city ? ` · born in ${d.settings.birth.city}` : ""}</p>
            </div>
          </div>
          <p className="text-dash-text">{reading.thought}</p>
          <p className="text-sm text-dash-muted">Lucky moment: <span className="text-dash-text">{reading.moment}</span></p>
          <Btn variant="ghost" small className="self-start" onClick={() => setEditing(true)}>Edit birth details</Btn>
        </>
      ) : (
        <>
          <BirthFields d={d} update={update} />
          {reading && <Btn small className="self-start" onClick={() => setEditing(false)}>Show my reading</Btn>}
        </>
      )}
    </Card>
  );
}

/* ---------- 8. Brain-dump ---------- */
type Choice = "today" | "week" | "note" | `list:${string}`;
const choiceOf = (it: DumpItem): Choice => (it.bucket === "list" ? `list:${it.list}` : it.bucket) as Choice;

function BrainDumpWidget({ d, update }: P) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<DumpItem[] | null>(null);
  const [msg, setMsg] = useState("");
  const todayK = todayKey(d.settings.timezone);
  const listNames = d.lists.map((l) => l.name);

  const sort = async () => {
    setMsg("");
    const out = await sortBrainDump(text, { today: todayK, listNames });
    setItems(out);
    if (!out.length) setMsg("Nothing to sort yet.");
  };

  const setChoice = (id: string, c: Choice) => setItems((xs) => xs!.map((it) => {
    if (it.id !== id) return it;
    if (c.startsWith("list:")) return { ...it, bucket: "list" as Bucket, list: c.slice(5) };
    return { ...it, bucket: c as Bucket };
  }));

  const save = () => {
    if (!items) return;
    const counts = { today: 0, week: 0, note: 0, list: 0 };
    update((x) => {
      let next = { ...x, tasks: [...x.tasks], lists: x.lists.map((l) => ({ ...l, items: [...l.items] })), notes: [...x.notes] };
      const noteLines: string[] = [];
      for (const it of items) {
        counts[it.bucket]++;
        if (it.bucket === "today") next.tasks.push({ id: uid("t"), text: it.text, date: todayK, scope: "today", done: false });
        else if (it.bucket === "week") {
          const date = it.date ?? weekStart(todayK);
          next.tasks.push({ id: uid("t"), text: it.text, date, scope: "week", done: false, anytime: !it.date || !!it.anytime });
        } else if (it.bucket === "note") noteLines.push(it.text);
        else {
          let list = next.lists.find((l) => l.name === it.list);
          if (!list) { list = { id: uid("l"), name: it.list || "Inbox", items: [] }; next.lists.push(list); }
          list.items.push({ id: uid("i"), text: it.text, done: false });
        }
      }
      if (noteLines.length) {
        const { day } = formatShort(todayK);
        next.notes.unshift({ id: uid("n"), title: `Brain-dump · ${day}`, body: noteLines.map((l) => `• ${l}`).join("\n"), updatedAt: Date.now() });
      }
      next = updateToday(next, (t) => ({ ...t, dumped: true }));
      return next;
    });
    setMsg(`Sorted: ${counts.today} for today, ${counts.week} this week, ${counts.note} to notes, ${counts.list} to lists.`);
    setItems(null);
    setText("");
  };

  const groups: { key: Bucket; label: string }[] = [
    { key: "today", label: "Today tasks" }, { key: "week", label: "This week" }, { key: "note", label: "Notes" }, { key: "list", label: "Lists" },
  ];

  return (
    <Card id="w-dump" title="Brain-dump" status={today(d).dumped ? "Done" : "Getting there"} goal="Say everything out loud. I'll sort it into today, this week, notes and lists.">
      {!items ? (
        <>
          <textarea rows={5} className={cx(inputClass, "text-base leading-relaxed")} aria-label="Brain-dump"
            placeholder={"Call the dentist today\nBuy tofu and spinach\nIdea for a reel about Tokyo cafés\nBook the Network Lab venue by Friday\nRemember: I focus better after the gym"}
            value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-dash-faint">On iPhone, tap the keyboard mic to dictate. One thought per line works best.</p>
            <Btn variant="primary" disabled={!text.trim()} onClick={sort}>Sort it</Btn>
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-3">
            {groups.map((g) => {
              const xs = items.filter((it) => it.bucket === g.key);
              return (
                <div key={g.key} className="rounded-xl bg-dash-bg/60 p-3">
                  <h3 className="mb-2 text-sm font-semibold text-dash-muted">{g.label} <span className="text-dash-faint">({xs.length})</span></h3>
                  <ul className="flex flex-col gap-2">
                    {xs.map((it) => (
                      <li key={it.id} className="flex flex-col gap-1.5 rounded-lg bg-dash-card p-2.5">
                        <span className="text-sm text-dash-text">{it.text}</span>
                        <div className="flex items-center gap-2">
                          <select aria-label={`Where should "${it.text}" go?`} className={cx(inputClass, "py-1.5 text-sm")}
                            value={choiceOf(it)} onChange={(e) => setChoice(it.id, e.target.value as Choice)}>
                            <option value="today">Today</option>
                            <option value="week">This week</option>
                            <option value="note">Note</option>
                            {listNames.map((n) => <option key={n} value={`list:${n}`}>List: {n}</option>)}
                          </select>
                          {it.bucket === "week" && it.date && !it.anytime && (
                            <span className="shrink-0 text-xs text-dash-faint">{formatShort(it.date).dow}</span>
                          )}
                          <Btn variant="ghost" small aria-label={`Drop "${it.text}"`} onClick={() => setItems((v) => v!.filter((x) => x.id !== it.id))}>×</Btn>
                        </div>
                      </li>
                    ))}
                    {!xs.length && <li className="text-xs text-dash-faint">Nothing here.</li>}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={() => setItems(null)}>Back to edit</Btn>
            <Btn variant="primary" disabled={!items.length} onClick={save}>Save to my planner</Btn>
          </div>
        </>
      )}
      <p role="status" className="text-sm text-dash-muted empty:hidden">{msg}</p>
    </Card>
  );
}

/* ---------- Today's tasks (top of Today) ---------- */
export function TodayTasks({ d, update }: P) {
  const key = todayKey(d.settings.timezone);
  const tasks = tasksOn(d, key).filter((t) => !t.anytime);
  const done = tasks.filter((t) => t.done).length;
  const status: Status = tasks.length && done === tasks.length ? "Done" : done ? "On track" : "Getting there";
  const patch = (id: string, p: Partial<(typeof tasks)[number]>) => update((x) => ({ ...x, tasks: x.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
  return (
    <Card id="w-tasks" title="Tasks" status={status} goal={`${done} of ${tasks.length} done`}>
      <ul className="flex flex-col">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <Check checked={t.done} onChange={(v) => patch(t.id, { done: v })} label={t.text}>
                {t.text}{" "}
                {t.goalId && d.goals.find((g) => g.id === t.goalId) && (
                  <span className="ml-2 inline-block rounded-full bg-dash-sky/15 px-2 py-0.5 align-middle text-[11px] font-medium text-dash-sky">
                    {d.goals.find((g) => g.id === t.goalId)!.title}
                  </span>
                )}
              </Check>
            </div>
            {!t.done && <Btn variant="ghost" small aria-label={`Move "${t.text}" to tomorrow`} title="Move to tomorrow"
              onClick={() => patch(t.id, { date: addDays(key, 1), scope: "week" })}>→</Btn>}
            <Btn variant="ghost" small aria-label={`Delete "${t.text}"`} onClick={() => update((x) => ({ ...x, tasks: x.tasks.filter((v) => v.id !== t.id) }))}>×</Btn>
          </li>
        ))}
      </ul>
      {!tasks.length && <p className="text-sm text-dash-faint">No tasks yet. Add one, or use the brain-dump.</p>}
      <AddRow placeholder="Add a task for today" label="Add a task for today"
        onAdd={(text) => update((x) => ({ ...x, tasks: [...x.tasks, { id: uid("t"), text, date: key, scope: "today", done: false }] }))} />
      <CoachNote name="Focus coach">{coach(d, "focus").tip}</CoachNote>
    </Card>
  );
}

export const WIDGETS: Record<WidgetId, (p: P) => JSX.Element> = {
  sleep: SleepWidget,
  food: FoodWidget,
  move: MoveWidget,
  supplements: SupplementsWidget,
  sugar: SugarWidget,
  joy: JoyWidget,
  stars: StarsWidget,
  dump: BrainDumpWidget,
};

export function widgetStatus(d: DashData, id: WidgetId): Status {
  switch (id) {
    case "sleep": return sleepStatus(d).status;
    case "food": return waterStatus(d);
    case "move": return moveStatus(d);
    case "supplements": return supplementStatus(d);
    case "sugar": return sugarStatus(d);
    case "joy": return today(d).joyDone ? "Done" : "Getting there";
    case "stars": return d.settings.birth.date ? "Done" : "Getting there";
    case "dump": return today(d).dumped ? "Done" : "Getting there";
  }
}

