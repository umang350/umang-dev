import Image from "next/image";
import React, { useState } from "react";
import type { DashData, Goal, GoalArea, GoalSource } from "../../lib/dash/types";
import type { Live } from "../../lib/dash/live";
import { Updater, uid } from "../../lib/dash/store";
import {
  average, daysLeft, dayOf, didWorkout, goalCurrent, goalProgress, habitDoneOn, lastNDays, latestFollowers,
  series, sleepOf, stepsOf, waterOf, workoutsByWeek,
} from "../../lib/dash/derive";
import { addDays, formatShort, todayKey } from "../../lib/dash/time";
import { AddRow, Btn, Card, Check, Field, ViewHeader, cx, inputClass } from "./ui";
import { Col, Columns, StatTile } from "./charts";

type P = { d: DashData; update: Updater };

const dayLabel = (k: string) => {
  const { dow, day } = formatShort(k);
  return `${dow} ${day}`;
};
const toCols = (pts: { date: string; value: number | null }[]): Col[] =>
  pts.map((p) => ({ key: p.date, label: dayLabel(p.date), short: formatShort(p.date).day, value: p.value }));

/* ---------- Trends ---------- */
const RANGES = [14, 30, 90] as const;

function bestStreak(d: DashData, test: (k: string) => boolean): number {
  const keys = Object.keys(d.days).sort();
  let best = 0, run = 0, prev = "";
  for (const k of keys) {
    if (test(k)) { run = prev && addDays(prev, 1) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; } else { run = 0; prev = ""; }
  }
  return best;
}

function delta(now: number | null, before: number | null, unit: string, upIsGood = true) {
  if (now === null || before === null) return undefined;
  const diff = Math.round((now - before) * 10) / 10;
  if (diff === 0) return { text: `same as the week before`, good: null };
  return { text: `${Math.abs(diff).toLocaleString()}${unit} vs the week before`, good: (diff > 0) === upIsGood };
}

export function TrendsView({ d }: { d: DashData }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const g = d.settings.goals;
  const todayK = todayKey(d.settings.timezone);
  const sleep = series(d, range, sleepOf);
  const water = series(d, range, waterOf);
  const steps = series(d, range, stepsOf);
  const s14 = series(d, 14, sleepOf), w14 = series(d, 14, waterOf), st14 = series(d, 14, stepsOf);
  const avg = (pts: typeof s14, from: number, to: number) => average(pts.slice(from, to));
  const r1 = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);
  const weeks = workoutsByWeek(d, 12);
  const month = todayK.slice(0, 7);
  const workoutsMonth = Object.values(d.days).filter((x) => x.date.startsWith(month) && didWorkout(x)).length;
  const heatDays = lastNDays(d, 28);

  return (
    <>
      <ViewHeader title="Trends" sub="How the last weeks actually went, from what you logged.">
        <div role="group" aria-label="Range" className="flex gap-1 rounded-full bg-dash-card p-1 ring-1 ring-white/5">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}
              className={cx("rounded-full px-3.5 py-1.5 text-sm font-medium transition", range === r ? "bg-dash-cream text-dash-navy" : "text-dash-muted hover:text-dash-text")}>
              {r} days
            </button>
          ))}
        </div>
      </ViewHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Sleep, 7-day average" value={r1(avg(s14, 7, 14)) === null ? "–" : `${r1(avg(s14, 7, 14))} h`} delta={delta(r1(avg(s14, 7, 14)), r1(avg(s14, 0, 7)), " h")} />
        <StatTile label="Water, 7-day average" value={r1(avg(w14, 7, 14)) === null ? "–" : `${r1(avg(w14, 7, 14))} L`} delta={delta(r1(avg(w14, 7, 14)), r1(avg(w14, 0, 7)), " L")} />
        <StatTile label="Steps, 7-day average" value={avg(st14, 7, 14) === null ? "–" : Math.round(avg(st14, 7, 14)!).toLocaleString()} delta={delta(avg(st14, 7, 14) && Math.round(avg(st14, 7, 14)!), avg(st14, 0, 7) && Math.round(avg(st14, 0, 7)!), "")} />
        <StatTile label="Workouts this month" value={String(workoutsMonth)} note={`Best sugar-free run: ${bestStreak(d, (k) => dayOf(d, k).sugarFree === true)} days`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Sleep" subtitle={`Hours a night, last ${range} days`}>
          <Columns title="Sleep hours" data={toCols(sleep)} target={{ value: g.sleepMin, label: "Goal" }} fmt={(v) => `${v} h`} highlight={todayK} empty="Log bedtime and wake time to start this chart." />
        </Card>
        <Card title="Water" subtitle={`Litres a day, last ${range} days`}>
          <Columns title="Water litres" data={toCols(water)} target={{ value: g.waterL, label: "Goal" }} fmt={(v) => `${v} L`} highlight={todayK} empty="Log a glass on Today to start this chart." />
        </Card>
        <Card title="Steps" subtitle={`Steps a day, last ${range} days`}>
          <Columns title="Steps" data={toCols(steps)} target={{ value: g.steps, label: "Goal" }} fmt={(v) => v.toLocaleString()} highlight={todayK} empty="Add your steps on Today to start this chart." />
        </Card>
        <Card title="Workouts" subtitle="Workouts a week, last 12 weeks">
          <Columns title="Workouts per week" highlight={weeks[weeks.length - 1].week} target={{ value: g.workoutsPerWeek, label: "Goal" }} fmt={(v) => `${v} workout${v === 1 ? "" : "s"}`}
            data={weeks.map((w) => ({ key: w.week, label: `Week of ${dayLabel(w.week)}`, short: formatShort(w.week).day, value: Object.keys(d.days).some((k) => k >= w.week && k < addDays(w.week, 7)) ? w.value : null }))}
            empty="Tap Gym or Quick workout on Today to start this chart." />
        </Card>
      </div>

      <Card title="Habits" subtitle="Last 28 days. Filled means done." className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-[3px] text-left">
            <caption className="sr-only">Habits done over the last 28 days</caption>
            <thead>
              <tr>
                <th scope="col" className="sr-only">Habit</th>
                {heatDays.map((k, i) => (
                  <th key={k} scope="col" className="w-4 p-0 text-center text-[10px] font-normal text-dash-faint">
                    <span aria-hidden>{i % 7 === 0 || k === todayK ? formatShort(k).day.split(" ")[0] : ""}</span>
                    <span className="sr-only">{dayLabel(k)}</span>
                  </th>
                ))}
                <th scope="col" className="pl-3 text-right text-xs font-normal text-dash-faint">Done</th>
              </tr>
            </thead>
            <tbody>
              {d.habits.map((h) => {
                const done = heatDays.filter((k) => habitDoneOn(d, h, k)).length;
                return (
                  <tr key={h.id}>
                    <th scope="row" className="whitespace-nowrap pr-3 text-sm font-medium text-dash-text">{h.name}</th>
                    {heatDays.map((k) => {
                      const on = habitDoneOn(d, h, k);
                      return (
                        <td key={k} className="p-0" title={`${h.name}, ${dayLabel(k)}: ${on ? "done" : "not done"}`}>
                          <span className={cx("block h-4 w-4 rounded-[4px]", on ? "bg-dash-sky" : "bg-dash-raised", k === todayK && "ring-1 ring-dash-amber")} />
                          <span className="sr-only">{on ? "done" : "not done"}</span>
                        </td>
                      );
                    })}
                    <td className="pl-3 text-right text-sm tabular-nums text-dash-muted">{done}/28</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ---------- Goals ---------- */
const AREAS: { id: GoalArea; label: string }[] = [
  { id: "content", label: "Content" }, { id: "community", label: "Community" }, { id: "fitness", label: "Fitness" },
  { id: "money", label: "Money" }, { id: "life", label: "Life" },
];
const SOURCES: { id: GoalSource; label: string }[] = [
  { id: "manual", label: "I update it" }, { id: "workouts", label: "Count logged workouts" }, { id: "instagram", label: "Latest Instagram followers" },
];

function GoalCard({ d, update, g }: P & { g: Goal }) {
  const [editing, setEditing] = useState(false);
  const p = goalProgress(d, g);
  const cur = goalCurrent(d, g);
  const left = daysLeft(d, g);
  const set = (patch: Partial<Goal>) => update((x) => ({ ...x, goals: x.goals.map((v) => (v.id === g.id ? { ...v, ...patch } : v)) }));
  const setMetric = (patch: Partial<Goal["metric"]>) => set({ metric: { ...g.metric, ...patch } });
  const tasks = d.tasks.filter((t) => t.goalId === g.id && !t.done);
  const todayK = todayKey(d.settings.timezone);
  return (
    <section aria-labelledby={`goal-${g.id}`} className="flex flex-col gap-5 rounded-[28px] bg-dash-card p-6 ring-1 ring-white/5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-dash-muted">{AREAS.find((a) => a.id === g.area)?.label}{left !== null && ` · ${left >= 0 ? `${left} days left` : `${-left} days past due`}`}</p>
          <h2 id={`goal-${g.id}`} className="mt-1 font-dash-display text-[32px] uppercase leading-[0.95] text-dash-text">{g.title}</h2>
        </div>
        <span className={cx("font-dash-display text-[44px] leading-none", p >= 1 ? "text-dash-amber" : "text-dash-cream")}>{Math.round(p * 100)}%</span>
      </header>

      <div className="h-3 overflow-hidden rounded-full bg-dash-raised" role="progressbar" aria-label={`${g.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
        <div className={cx("h-full rounded-full transition-[width] duration-500", p >= 1 ? "bg-dash-amber" : "bg-dash-sky")} style={{ width: `${p * 100}%` }} />
      </div>

      {g.metric.target > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-dash-text"><span className="text-2xl font-semibold">{cur.toLocaleString()}</span> <span className="text-dash-muted">of {g.metric.target.toLocaleString()} {g.metric.unit}</span></p>
          {g.metric.source === "manual" && (
            <div className="ml-auto flex gap-2">
              <Btn small aria-label={`Lower ${g.title} by one`} onClick={() => setMetric({ current: Math.max(0, g.metric.current - 1) })}>−1</Btn>
              <Btn small variant="primary" aria-label={`Add one to ${g.title}`} onClick={() => setMetric({ current: g.metric.current + 1 })}>+1</Btn>
            </div>
          )}
          {g.metric.source === "workouts" && <p className="w-full text-xs text-dash-faint">Counted from workouts logged since {formatShort(g.metric.start || todayK).day}.</p>}
          {g.metric.source === "instagram" && <p className="w-full text-xs text-dash-faint">Uses the latest follower count you logged on Creator.</p>}
        </div>
      )}

      <div>
        <h3 className="mb-1 text-sm font-semibold text-dash-muted">Milestones</h3>
        <ul>
          {g.milestones.map((m) => (
            <li key={m.id} className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <Check checked={m.done} label={m.text} onChange={(v) => set({ milestones: g.milestones.map((x) => (x.id === m.id ? { ...x, done: v } : x)) })} />
              </div>
              {editing && <Btn variant="ghost" small aria-label={`Remove milestone "${m.text}"`} onClick={() => set({ milestones: g.milestones.filter((x) => x.id !== m.id) })}>×</Btn>}
            </li>
          ))}
        </ul>
        <AddRow placeholder="Add a milestone" label={`Add a milestone to ${g.title}`} onAdd={(text) => set({ milestones: [...g.milestones, { id: uid("m"), text, done: false }] })} />
      </div>

      <div>
        <h3 className="mb-1 text-sm font-semibold text-dash-muted">Next actions</h3>
        {tasks.length ? (
          <ul className="mb-2 flex flex-col gap-1 text-sm text-dash-text">
            {tasks.map((t) => <li key={t.id} className="flex justify-between gap-3"><span>{t.text}</span><span className="shrink-0 text-xs text-dash-faint">{t.anytime ? "this week" : t.date === todayK ? "today" : formatShort(t.date).dow}</span></li>)}
          </ul>
        ) : <p className="mb-2 text-sm text-dash-faint">No open tasks for this goal.</p>}
        <AddRow placeholder="Add a task for today" label={`Add a task for today towards ${g.title}`} button="Add"
          onAdd={(text) => update((x) => ({ ...x, tasks: [...x.tasks, { id: uid("t"), text, date: todayK, scope: "today", done: false, goalId: g.id }] }))} />
      </div>

      <div className="flex justify-between gap-2 border-t border-white/5 pt-4">
        <Btn variant="ghost" small aria-expanded={editing} onClick={() => setEditing((v) => !v)}>{editing ? "Done editing" : "Edit goal"}</Btn>
        {editing && <Btn variant="danger" small onClick={() => { if (window.confirm(`Delete the goal "${g.title}"?`)) update((x) => ({ ...x, goals: x.goals.filter((v) => v.id !== g.id), tasks: x.tasks.map((t) => (t.goalId === g.id ? { ...t, goalId: undefined } : t)) })); }}>Delete goal</Btn>}
      </div>
      {editing && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Goal" className="col-span-2"><input className={inputClass} value={g.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label="Area"><select className={inputClass} value={g.area} onChange={(e) => set({ area: e.target.value as GoalArea })}>{AREAS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></Field>
          <Field label="Due"><input type="date" className={inputClass} value={g.due} onChange={(e) => set({ due: e.target.value })} /></Field>
          <Field label="Progress from" className="col-span-2"><select className={inputClass} value={g.metric.source} onChange={(e) => setMetric({ source: e.target.value as GoalSource })}>{SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
          {g.metric.source === "manual" && <Field label="Current"><input type="number" inputMode="decimal" min={0} className={inputClass} value={g.metric.current} onChange={(e) => setMetric({ current: Math.max(0, Number(e.target.value) || 0) })} /></Field>}
          <Field label="Target" hint="0 = track by milestones"><input type="number" inputMode="decimal" min={0} className={inputClass} value={g.metric.target} onChange={(e) => setMetric({ target: Math.max(0, Number(e.target.value) || 0) })} /></Field>
          <Field label="Unit"><input className={inputClass} value={g.metric.unit} onChange={(e) => setMetric({ unit: e.target.value })} /></Field>
          {g.metric.source === "workouts" && <Field label="Count from"><input type="date" className={inputClass} value={g.metric.start} onChange={(e) => setMetric({ start: e.target.value })} /></Field>}
        </div>
      )}
    </section>
  );
}

export function GoalsView({ d, update }: P) {
  const todayK = todayKey(d.settings.timezone);
  return (
    <>
      <ViewHeader title="Goals" sub="The bigger things the days add up to. Tasks you link here show up on Today with the goal's name." />
      <div className="grid gap-4 lg:grid-cols-2">
        {d.goals.map((g) => <GoalCard key={g.id} d={d} update={update} g={g} />)}
        <section className="flex flex-col justify-center gap-3 rounded-[28px] border border-dashed border-dash-line p-6">
          <h2 className="font-dash-display text-2xl uppercase leading-none text-dash-muted">New goal</h2>
          <AddRow placeholder="What do you want to get done?" label="New goal" button="Create"
            onAdd={(title) => update((x) => ({ ...x, goals: [...x.goals, { id: uid("g"), title, area: "life", due: "", metric: { source: "manual", current: 0, target: 0, unit: "", start: todayK }, milestones: [] }] }))} />
        </section>
      </div>
    </>
  );
}

/* ---------- Creator ---------- */
const compactNum = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const ago = (iso: string) => {
  const days = Math.round((Date.now() - Date.parse(iso)) / 86400000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : days < 30 ? `${days} days ago` : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export function CreatorView({ d, update, live }: P & { live: Live | null }) {
  const todayK = todayKey(d.settings.timezone);
  const c = live?.creator;
  const yt = c?.youtube;
  const latest = latestFollowers(d);
  const log = [...d.igLog].sort((a, b) => a.date.localeCompare(b.date));
  const first = log[0];
  const igGoal = d.goals.find((g) => g.metric.source === "instagram");
  const [ig, setIg] = useState("");
  const ideas = d.lists.find((l) => /content/i.test(l.name));
  const openIdeas = ideas?.items.filter((i) => !i.done) ?? [];

  const logFollowers = (n: number) => update((x) => ({ ...x, igLog: [...x.igLog.filter((e) => e.date !== todayK), { date: todayK, followers: n }] }));

  return (
    <>
      <ViewHeader title="Creator" sub="Your channels in one place. YouTube, Substack and GitHub update by themselves; Instagram you log by hand." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="YouTube subscribers" value={yt ? compactNum(yt.subscribers) : "–"} note={yt ? `${compactNum(yt.views)} total views` : undefined} />
        <StatTile label="Instagram followers" value={latest !== null ? compactNum(latest) : "–"}
          delta={latest !== null && first && first.date !== todayK ? { text: `${(latest - first.followers).toLocaleString()} since ${formatShort(first.date).day}`, good: latest >= first.followers } : undefined}
          note={latest === null ? "Log today's count below" : undefined} />
        <StatTile label="Last Substack post" value={c?.substack[0] ? ago(c.substack[0].date) : "–"} note={c?.substack[0]?.title} />
        <StatTile label="Content ideas waiting" value={String(openIdeas.length)} note={ideas ? `In your ${ideas.name} list` : undefined} />
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-12">
        <Card title="YouTube" subtitle={yt ? `${yt.videos} videos` : undefined} className="lg:col-span-7">
          {!live ? <p className="text-sm text-dash-faint">Loading…</p> : !yt ? (
            <p className="text-sm text-dash-muted">YouTube stats need <code className="text-dash-amber">GOOGLE_API_KEY</code> and <code className="text-dash-amber">YOUTUBE_CHANNEL_ID</code> in Vercel, the same ones /stats uses.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {yt.recent.map((v) => (
                <li key={v.id}>
                  <a href={`https://youtu.be/${v.id}`} target="_blank" rel="noreferrer" className="group flex items-center gap-4 rounded-2xl p-1.5 transition hover:bg-white/5">
                    <span className="relative h-[68px] w-[120px] shrink-0 overflow-hidden rounded-xl bg-dash-raised">
                      {v.thumb && <Image src={v.thumb} alt="" fill sizes="120px" className="object-cover" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block overflow-hidden text-sm font-medium text-dash-text [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [display:-webkit-box] group-hover:underline">{v.title}</span>
                      <span className="mt-1 block text-xs text-dash-faint">{v.views.toLocaleString()} views · {v.likes.toLocaleString()} likes · {ago(v.publishedAt)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Card title="Instagram" subtitle="Log your follower count every few days to see the curve.">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = Math.round(Number(ig)); if (n > 0) { logFollowers(n); setIg(""); } }}>
              <input type="number" inputMode="numeric" min={0} className={inputClass} placeholder={latest !== null ? String(latest) : "Followers today"} aria-label="Instagram followers today" value={ig} onChange={(e) => setIg(e.target.value)} />
              <Btn type="submit" variant="primary" disabled={!(Number(ig) > 0)}>Log</Btn>
            </form>
            <Columns title="Instagram followers" height={120} highlight={todayK} fmt={(v) => v.toLocaleString()}
              data={log.slice(-20).map((e) => ({ key: e.date, label: dayLabel(e.date), short: formatShort(e.date).day, value: e.followers }))}
              target={igGoal && igGoal.metric.target ? { value: igGoal.metric.target, label: "Goal" } : undefined}
              empty="No counts logged yet." />
            {igGoal && <p className="text-xs text-dash-faint">{Math.round(goalProgress(d, igGoal) * 100)}% of “{igGoal.title}”.</p>}
          </Card>

          <Card title="Substack">
            {!c ? <p className="text-sm text-dash-faint">Loading…</p> : c.substack.length === 0 ? <p className="text-sm text-dash-muted">The feed couldn&apos;t be read right now.</p> : (
              <ul className="flex flex-col divide-y divide-white/5">
                {c.substack.map((p) => (
                  <li key={p.href} className="py-2.5">
                    <a href={p.href} target="_blank" rel="noreferrer" className="block text-sm font-medium text-dash-text hover:underline">{p.title}</a>
                    <span className="text-xs text-dash-faint">{ago(p.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {c?.github && (
            <Card title="GitHub">
              <p className="text-dash-text"><span className="text-2xl font-semibold">{c.github.followers}</span> <span className="text-dash-muted">followers</span> <span className="ml-3 text-2xl font-semibold">{c.github.stars}</span> <span className="text-dash-muted">stars</span></p>
            </Card>
          )}
        </div>
      </div>

      {ideas && (
        <Card title="Next ideas" subtitle={`From ${ideas.name}. Tick one off when it's posted.`} className="mt-4">
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {openIdeas.slice(0, 8).map((i) => (
              <li key={i.id}><Check checked={false} label={i.text} onChange={() => update((x) => ({ ...x, lists: x.lists.map((l) => (l.id === ideas.id ? { ...l, items: l.items.map((it) => (it.id === i.id ? { ...it, done: true } : it)) } : l)) }))} /></li>
            ))}
          </ul>
          {!openIdeas.length && <p className="text-sm text-dash-faint">No ideas waiting. Brain-dump some on Today.</p>}
        </Card>
      )}
    </>
  );
}
