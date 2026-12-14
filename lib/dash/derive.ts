// Read-only numbers computed from saved data: progress, statuses, streaks.
import type { DashData, Day, Goal, Habit, Status } from "./types";
import { addDays, hourNow, sleepHours, todayKey, weekKeys } from "./time";
import { emptyDay } from "./store";

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function today(d: DashData): Day {
  const key = todayKey(d.settings.timezone);
  return d.days[key] ?? emptyDay(key);
}

export function dayOf(d: DashData, key: string): Day {
  return d.days[key] ?? emptyDay(key);
}

export const waterTotal = (day: Day) => round2(day.water.reduce((a, b) => a + b, 0));
export const didWorkout = (day: Day) => day.activities.includes("gym") || day.activities.includes("quick");

export function workoutsThisWeek(d: DashData): number {
  return weekKeys(todayKey(d.settings.timezone)).filter((k) => didWorkout(dayOf(d, k))).length;
}

export function habitDoneOn(d: DashData, h: Habit, key: string): boolean {
  const day = dayOf(d, key);
  if (day.habitsDone.includes(h.id)) return true;
  switch (h.link) {
    case "workout": return didWorkout(day);
    case "stretch": return day.activities.includes("stretch");
    case "water": return waterTotal(day) >= d.settings.goals.waterL;
    case "sugar": return day.sugarFree === true;
    case "phone": return day.phoneAway;
    default: return false;
  }
}

/** Consecutive days ending today, or yesterday if today isn't done yet. */
export function streak(isDone: (key: string) => boolean, todayK: string): number {
  let k = isDone(todayK) ? todayK : addDays(todayK, -1);
  let n = 0;
  while (isDone(k) && n < 3650) { n++; k = addDays(k, -1); }
  return n;
}

export function habitStreak(d: DashData, h: Habit): number {
  return streak((k) => habitDoneOn(d, h, k), todayKey(d.settings.timezone));
}

export function sugarStreak(d: DashData): number {
  return streak((k) => dayOf(d, k).sugarFree === true, todayKey(d.settings.timezone));
}

export const MEDALS = [3, 7, 14, 30];
export function nextMedal(n: number): number | null {
  return MEDALS.find((m) => m > n) ?? null;
}

export function sleepStatus(d: DashData): { hours: number | null; status: Status } {
  const day = today(d);
  const hours = sleepHours(day.bedtime, day.wake);
  const { sleepMin, sleepMax } = d.settings.goals;
  if (hours === null) return { hours, status: "Getting there" };
  if (hours >= sleepMin && hours <= sleepMax) return { hours, status: "Done" };
  if (hours >= sleepMin - 1) return { hours, status: "On track" };
  return { hours, status: "Getting there" };
}

/** Share of the daily water goal you'd expect by now (7:00 to 21:00). */
export function expectedWaterShare(d: DashData): number {
  const h = hourNow(d.settings.timezone);
  return Math.min(1, Math.max(0, (h - 7) / 14));
}

export function waterStatus(d: DashData): Status {
  const total = waterTotal(today(d));
  const goal = d.settings.goals.waterL;
  if (total >= goal) return "Done";
  if (total > 0 && total >= goal * expectedWaterShare(d) - 0.25) return "On track";
  return "Getting there";
}

export function moveStatus(d: DashData): Status {
  const day = today(d);
  const done = workoutsThisWeek(d);
  const goal = d.settings.goals.workoutsPerWeek;
  if (done >= goal || didWorkout(day)) return "Done";
  const dayOfWeek = weekKeys(day.date).indexOf(day.date) + 1;
  // On pace if workouts so far keep up with goal spread over the week.
  if (done >= Math.floor((goal * dayOfWeek) / 7) || day.activities.length > 0) return "On track";
  return "Getting there";
}

export function supplementStatus(d: DashData): Status {
  const n = d.supplements.length;
  const done = today(d).supplementsDone.filter((id) => d.supplements.some((s) => s.id === id)).length;
  if (n > 0 && done >= n) return "Done";
  if (done > 0) return "On track";
  return "Getting there";
}

export function sugarStatus(d: DashData): Status {
  const day = today(d);
  if (day.sugarFree === true) return "Done";
  if (day.sugarFree === null && sugarStreak(d) > 0) return "On track";
  return "Getting there";
}

export function joyIndexFor(d: DashData): number {
  const day = today(d);
  const n = d.settings.joyPrompts.length;
  if (n === 0) return -1;
  if (day.joyIndex >= 0 && day.joyIndex < n) return day.joyIndex;
  // A stable pick per date, so the prompt doesn't change on reload.
  let h = 0;
  for (const c of day.date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % n;
}

export function tasksOn(d: DashData, key: string) {
  return d.tasks.filter((t) => t.date === key);
}

/* ---------- Goals ---------- */
export function latestFollowers(d: DashData): number | null {
  const log = [...d.igLog].sort((a, b) => a.date.localeCompare(b.date));
  return log.length ? log[log.length - 1].followers : null;
}

export function goalCurrent(d: DashData, g: Goal): number {
  if (g.metric.source === "workouts") {
    const from = g.metric.start || "0000";
    return Object.values(d.days).filter((day) => day.date >= from && didWorkout(day)).length;
  }
  if (g.metric.source === "instagram") return latestFollowers(d) ?? g.metric.current;
  return g.metric.current;
}

/** 0..1, from the metric when it has a target, otherwise from milestones. */
export function goalProgress(d: DashData, g: Goal): number {
  if (g.metric.target > 0) return Math.max(0, Math.min(1, goalCurrent(d, g) / g.metric.target));
  const n = g.milestones.length;
  return n ? g.milestones.filter((m) => m.done).length / n : 0;
}

/** Days until the due date, or null without one. */
export function daysLeft(d: DashData, g: Goal): number | null {
  if (!g.due) return null;
  const t = todayKey(d.settings.timezone);
  return Math.round((Date.parse(`${g.due}T00:00:00Z`) - Date.parse(`${t}T00:00:00Z`)) / 86400000);
}

/* ---------- Trends ---------- */
export type Point = { date: string; value: number | null };

export function lastNDays(d: DashData, n: number): string[] {
  const t = todayKey(d.settings.timezone);
  return Array.from({ length: n }, (_, i) => addDays(t, i - n + 1));
}

export function series(d: DashData, n: number, pick: (day: Day) => number | null): Point[] {
  return lastNDays(d, n).map((k) => ({ date: k, value: d.days[k] ? pick(d.days[k]) : null }));
}

export const sleepOf = (day: Day) => sleepHours(day.bedtime, day.wake);
export const waterOf = (day: Day) => (day.water.length ? waterTotal(day) : null);
export const stepsOf = (day: Day) => (day.steps ? day.steps : null);

export function average(points: Point[]): number | null {
  const v = points.map((p) => p.value).filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Workout count for each of the last n weeks (Monday start), oldest first. */
export function workoutsByWeek(d: DashData, n: number): { week: string; value: number }[] {
  const t = todayKey(d.settings.timezone);
  return Array.from({ length: n }, (_, i) => {
    const monday = addDays(weekKeys(t)[0], (i - n + 1) * 7);
    return { week: monday, value: weekKeys(monday).filter((k) => didWorkout(dayOf(d, k))).length };
  });
}
