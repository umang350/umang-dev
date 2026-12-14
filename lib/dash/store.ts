// The dashboard's data layer. Every read and write of saved data goes through
// this module, so moving from localStorage to a database later means
// replacing loadData/saveData (and making them async) without touching the UI.
import { useCallback, useEffect, useRef, useState } from "react";
import type { DashData, Day } from "./types";
import { safeTz, todayKey, weekStart } from "./time";

const STORAGE_KEY = "umang-dash:v1";

export function uid(prefix = "x"): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyDay(date: string): Day {
  return {
    date, bedtime: "", wake: "", phoneAway: false, water: [], meals: "", steps: 0,
    activities: [], supplementsDone: [], joyIndex: -1, joyDone: false, sugarFree: null,
    habitsDone: [], dumped: false,
  };
}

// Fill anything missing (older exports, hand-edited JSON) from the seed, and
// roll the calendar over to today.
export function normalize(raw: any, seed: DashData): DashData {
  const d: DashData = {
    ...seed,
    ...(raw && typeof raw === "object" ? raw : {}),
    version: 1,
  };
  d.settings = { ...seed.settings, ...(raw?.settings ?? {}) };
  d.settings.goals = { ...seed.settings.goals, ...(raw?.settings?.goals ?? {}) };
  d.settings.birth = { ...seed.settings.birth, ...(raw?.settings?.birth ?? {}) };
  d.settings.timezone = safeTz(d.settings.timezone);
  // Keep the widget order valid: drop unknown ids, append any new ones.
  const known = seed.settings.widgetOrder;
  const order = (d.settings.widgetOrder ?? []).filter((w) => known.includes(w));
  for (const w of known) if (!order.includes(w)) order.push(w);
  d.settings.widgetOrder = order;
  for (const k of ["days"] as const) if (!d[k] || typeof d[k] !== "object") d[k] = {};
  for (const k of ["habits", "supplements", "tasks", "notes", "lists", "goals", "igLog"] as const) {
    if (!Array.isArray(d[k])) (d as any)[k] = (seed as any)[k];
  }
  for (const key of Object.keys(d.days)) d.days[key] = { ...emptyDay(key), ...d.days[key] };
  return rollover(d);
}

// Daily reset. Today's counters live in days[today], so a new date starts
// fresh by itself and history stays. Here we also date undated seed tasks
// and carry unfinished tasks forward: dated ones to today, "anytime this
// week" ones to the current week.
export function rollover(d: DashData): DashData {
  const today = todayKey(d.settings.timezone);
  const monday = weekStart(today);
  let changed = false;
  const tasks = d.tasks.map((t) => {
    if (!t.date) { changed = true; return { ...t, date: t.scope === "week" ? monday : today, anytime: t.scope === "week" }; }
    if (t.done) return t;
    if (!t.anytime && t.date < today) { changed = true; return { ...t, date: today, scope: "today" as const }; }
    if (t.anytime && t.date < monday) { changed = true; return { ...t, date: monday }; }
    return t;
  });
  if (!d.days[today]) {
    changed = true;
    return { ...d, tasks, days: { ...d.days, [today]: emptyDay(today) } };
  }
  return changed ? { ...d, tasks } : d;
}

export function loadData(seed: DashData): DashData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw), seed);
  } catch {
    // Unreadable data: start from the seed rather than crash. The broken copy
    // is kept under a backup key so nothing is lost.
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) window.localStorage.setItem(`${STORAGE_KEY}:broken-${Date.now()}`, raw);
    } catch { /* storage unavailable */ }
  }
  return normalize(seed, seed);
}

export function saveData(d: DashData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    // Storage full or blocked (e.g. some private modes); the page still works
    // for this visit.
  }
}

export function clearData() {
  try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

export function exportJson(d: DashData): string {
  return JSON.stringify({ ...d, exportedAt: new Date().toISOString() }, null, 2);
}

export function importJson(text: string, seed: DashData): DashData {
  const raw = JSON.parse(text);
  if (!raw || typeof raw !== "object" || raw.version !== 1 || !raw.settings) {
    throw new Error("This file is not a dashboard export.");
  }
  delete raw.exportedAt;
  return normalize(raw, seed);
}

export type Updater = (fn: (d: DashData) => DashData) => void;

/** React hook: the loaded data plus an updater that saves on every change. */
export function useDash(seed: DashData) {
  const [data, setData] = useState<DashData | null>(null);
  const seedRef = useRef(seed);

  useEffect(() => {
    setData(loadData(seedRef.current));
    // Roll over at midnight (and after the phone wakes up from sleep).
    const tick = () => setData((d) => (d ? rollover(d) : d));
    const id = window.setInterval(tick, 30_000);
    const onVis = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", onVis);
    // Keep two open tabs in step.
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try { setData(normalize(JSON.parse(e.newValue), seedRef.current)); } catch { /* ignore */ }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => { if (data) saveData(data); }, [data]);

  const update: Updater = useCallback((fn) => {
    setData((d) => (d ? rollover(fn(rollover(d))) : d));
  }, []);

  const replace = useCallback((d: DashData) => setData(normalize(JSON.parse(JSON.stringify(d)), seedRef.current)), []);

  return { data, update, replace };
}

/** Change today's record. */
export function updateToday(d: DashData, fn: (day: Day) => Day): DashData {
  const key = todayKey(d.settings.timezone);
  const day = d.days[key] ?? emptyDay(key);
  return { ...d, days: { ...d.days, [key]: fn(day) } };
}
