// Read-only numbers computed from saved data: progress, statuses, streaks.
import type { DashData, Day, Habit, Status } from "./types";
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
