// The four coaches. Each reads today's logged data and returns a status plus
// one short, specific suggestion, using plain rules (no AI API).
import type { DashData, Status } from "./types";
import {
  didWorkout, expectedWaterShare, moveStatus, round2, sleepStatus, tasksOn, today,
  waterStatus, waterTotal, workoutsThisWeek,
} from "./derive";
import { hourNow, todayKey, weekKeys } from "./time";

export type CoachId = "food" | "fitness" | "sleep" | "focus";
export type CoachCard = { id: CoachId; name: string; status: Status; today: string; tip: string };

const PROTEIN = /\b(tofu|tempeh|natto|lentil|dal|daal|beans?|chickpea|chana|rajma|edamame|paneer|seitan|soy|protein|yogh?urt|quinoa|peanut|hummus|greek)\b/i;

function fmtTime(mins: number): string {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function coachCards(d: DashData): CoachCard[] {
  const day = today(d);
  const g = d.settings.goals;
  const hour = hourNow(d.settings.timezone);
  const key = todayKey(d.settings.timezone);

  // Food
  const water = waterTotal(day);
  const waterLeft = round2(Math.max(0, g.waterL - water));
  let foodTip: string;
  if (water >= g.waterL) {
    foodTip = "Water goal done. Keep a glass by the bed for tomorrow morning.";
  } else if (hour >= 17 && water < g.waterL / 2) {
    foodTip = `It's evening and you're at ${water} L of ${g.waterL} L. Fill a bottle now and finish it before 9 pm.`;
  } else if (water === 0 && hour >= 10) {
    foodTip = "No water logged yet today. Start with one glass right now.";
  } else if (water < g.waterL * expectedWaterShare(d) - 0.25) {
    foodTip = `You're a little behind on water, ${waterLeft} L to go. One bottle before your next break gets you back on pace.`;
  } else if (!day.meals.trim() && hour >= 13) {
    foodTip = "Nothing logged for meals yet. Note lunch, and make sure it has a protein: tofu, natto, dal or edamame.";
  } else if (day.meals.trim() && !PROTEIN.test(day.meals)) {
    foodTip = "Today's meals look light on protein. Add tofu, tempeh or a lentil dish to dinner.";
  } else {
    foodTip = `On pace. ${waterLeft} L of water left for today.`;
  }

  // Fitness
  const done = workoutsThisWeek(d);
  const daysLeft = 7 - weekKeys(key).indexOf(key); // including today
  const need = Math.max(0, g.workoutsPerWeek - done);
  let fitTip: string;
  if (didWorkout(day) && !day.activities.includes("stretch")) {
    fitTip = "Workout logged. Do the 10-minute stretch tonight to help recovery.";
  } else if (need === 0) {
    fitTip = day.steps < g.steps
      ? `Weekly workouts done. Keep moving: ${(g.steps - day.steps).toLocaleString()} steps to today's goal.`
      : "Weekly workouts and today's steps are done. Rest well.";
  } else if (need >= daysLeft) {
    fitTip = `${need} workout${need > 1 ? "s" : ""} left and ${daysLeft} day${daysLeft > 1 ? "s" : ""} in the week. Do a 20-minute quick workout today.`;
  } else if (hour >= 16 && day.steps < g.steps / 2) {
    fitTip = `${day.steps.toLocaleString()} steps so far. A 30-minute walk adds about 3,500.`;
  } else {
    fitTip = `${done} of ${g.workoutsPerWeek} workouts this week. A gym session today keeps you ahead.`;
  }

  // Sleep
  const sl = sleepStatus(d);
  const wakeM = /^(\d{1,2}):(\d{2})$/.exec(day.wake || "07:00");
  const wakeMins = wakeM ? Number(wakeM[1]) * 60 + Number(wakeM[2]) : 420;
  const target = fmtTime(wakeMins - g.sleepMin * 60 - 30);
  let sleepTip: string;
  if (sl.hours === null) {
    sleepTip = "Log last night's bedtime and wake time to get a bedtime target.";
  } else if (sl.hours < g.sleepMin) {
    sleepTip = `${sl.hours} h last night. Be in bed by ${target} tonight to get ${g.sleepMin} h.`;
  } else if (sl.hours > g.sleepMax) {
    sleepTip = `${sl.hours} h is above your range. Keep the same wake time tomorrow, even if tired.`;
  } else if (!day.phoneAway && hour >= 20) {
    sleepTip = `Good sleep last night. Phone away by ${fmtTime(wakeMins - g.sleepMin * 60 - 60)} to repeat it.`;
  } else {
    sleepTip = `${sl.hours} h last night, in range. Aim for bed around ${target} again tonight.`;
  }

  // Focus
  const tasks = tasksOn(d, key).filter((t) => !t.anytime);
  const open = tasks.filter((t) => !t.done);
  const closed = tasks.length - open.length;
  let focusStatus: Status = "Getting there";
  if (tasks.length > 0 && open.length === 0) focusStatus = "Done";
  else if (closed > 0) focusStatus = "On track";
  let focusTip: string;
  if (tasks.length === 0) {
    focusTip = day.dumped
      ? "No tasks for today. Pick one thing from this week and pull it into today."
      : "No tasks for today yet. Brain-dump for two minutes to get them out of your head.";
  } else if (open.length === 0) {
    focusTip = "All of today's tasks are done. Write tomorrow's first task now.";
  } else if (open.length > 5) {
    focusTip = `${open.length} tasks open. Pick the 3 that matter and move the rest to this week.`;
  } else if (hour >= 18) {
    focusTip = `${open.length} task${open.length > 1 ? "s" : ""} still open. Move what won't happen tonight to tomorrow.`;
  } else {
    focusTip = `Start with: "${open[0].text}".`;
  }

  return [
    { id: "food", name: "Food coach", status: waterStatus(d), today: `${water} L of ${g.waterL} L water${day.meals.trim() ? ", meals logged" : ""}`, tip: foodTip },
    { id: "fitness", name: "Fitness coach", status: moveStatus(d), today: `${done}/${g.workoutsPerWeek} workouts this week, ${day.steps.toLocaleString()} steps`, tip: fitTip },
    { id: "sleep", name: "Sleep coach", status: sl.status, today: sl.hours === null ? "Not logged" : `${sl.hours} h last night`, tip: sleepTip },
    { id: "focus", name: "Focus coach", status: focusStatus, today: `${closed} of ${tasks.length} tasks done`, tip: focusTip },
  ];
}
