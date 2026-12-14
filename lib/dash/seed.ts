// Defaults for a first visit. Imported only by getServerSideProps in
// pages/dash.tsx, so none of this is in the public JavaScript bundle: it
// reaches the browser only after the password check.
import type { DashData } from "./types";
import { DEFAULT_TZ, todayKey } from "./time";

export function seedData(): DashData {
  const today = todayKey(DEFAULT_TZ);
  const year = Number(today.slice(0, 4));
  return {
    version: 1,
    settings: {
      name: "Umang",
      greeting: "",
      city: "Tokyo",
      timezone: DEFAULT_TZ,
      goals: { sleepMin: 7, sleepMax: 9, waterL: 1.5, glassL: 0.25, bottleL: 0.5, workoutsPerWeek: 3, steps: 8000 },
      widgetOrder: ["dump", "sleep", "food", "move", "supplements", "sugar", "joy", "stars"],
      joyPrompts: [
        "Solo coffee date somewhere new in your neighbourhood",
        "One hour with no phone after dinner",
        "Walk a street in Tokyo you have never walked",
        "Try a new konbini snack and rate it honestly",
        "Cook a new vegetarian dish from scratch",
        "Sit in a park for 15 minutes, no headphones",
        "Write a thank-you message to someone in Network Lab",
        "Visit a bookshop and buy the first book that catches your eye",
        "Sentō or onsen evening",
        "Take one photo just for you, not for content",
        "Call a friend instead of texting",
        "Go to bed 30 minutes early with a paper book",
      ],
      weekGoals: [
        "3 gym sessions",
        "Post 2 pieces of content",
        "Plan the next Network Lab meetup",
      ],
      birth: { date: "", time: "", city: "" },
    },
    days: {},
    habits: [
      { id: "h-workout", name: "Workout", link: "workout" },
      { id: "h-stretch", name: "Stretch", link: "stretch" },
      { id: "h-water", name: "Water goal", link: "water" },
      { id: "h-sugar", name: "Sugar-free", link: "sugar" },
      { id: "h-phone", name: "Phone away before bed", link: "phone" },
      { id: "h-content", name: "Content post", link: "none" },
    ],
    supplements: [
      { id: "s-b12", name: "Vitamin B12", note: "morning" },
      { id: "s-d3", name: "Vitamin D3", note: "with lunch" },
      { id: "s-omega", name: "Algae omega-3", note: "with food" },
      { id: "s-iron", name: "Iron", note: "not with tea or coffee" },
    ],
    tasks: [
      { id: "t-seed-1", text: "Reply to Network Lab speaker DMs", date: "", scope: "today", done: false },
      { id: "t-seed-2", text: "Film one short for this week", date: "", scope: "today", done: false, goalId: "g-content" },
      { id: "t-seed-3", text: "Book the venue for the next Network Lab meetup", date: "", scope: "week", done: false, goalId: "g-network" },
    ],
    notes: [
      {
        id: "n-seed-1",
        title: "How this dashboard works",
        body: "Everything here lives in this browser only. Export a backup from Me now and then.\n\nBrain-dump on Today sorts what you type into tasks, notes and lists.",
        updatedAt: 0,
      },
    ],
    goals: [
      {
        id: "g-content", title: "Grow Instagram to 10K followers", area: "content", due: `${year + 1}-12-31`,
        metric: { source: "instagram", current: 3500, target: 10000, unit: "followers", start: today },
        milestones: [
          { id: "m1", text: "Post 3 reels a week for a month", done: false },
          { id: "m2", text: "Pick one content pillar and stick to it", done: false },
          { id: "m3", text: "First collab with another Tokyo creator", done: false },
        ],
      },
      {
        id: "g-network", title: "Run a Network Lab meetup every month", area: "community", due: `${year + 1}-12-31`,
        metric: { source: "manual", current: 0, target: 12, unit: "meetups", start: today },
        milestones: [
          { id: "m4", text: "Lock a regular venue", done: false },
          { id: "m5", text: "Build a speaker shortlist for 3 months", done: false },
          { id: "m6", text: "Set up a members' feedback form", done: false },
        ],
      },
      {
        id: "g-fitness", title: "Gym 3 times a week for 12 weeks", area: "fitness", due: "",
        metric: { source: "workouts", current: 0, target: 36, unit: "workouts", start: today },
        milestones: [
          { id: "m7", text: "Fix a weekly gym schedule", done: false },
          { id: "m8", text: "Hit protein goal on gym days", done: false },
        ],
      },
      {
        id: "g-money", title: "Build a 6-month emergency fund", area: "money", due: `${year + 1}-06-30`,
        metric: { source: "manual", current: 0, target: 100, unit: "%", start: today },
        milestones: [
          { id: "m9", text: "Work out monthly expenses", done: false },
          { id: "m10", text: "Set up an automatic transfer on payday", done: false },
        ],
      },
    ],
    igLog: [],
    lists: [
      {
        id: "l-groceries", name: "Groceries", items: [
          { id: "g1", text: "Tofu (firm)", done: false },
          { id: "g2", text: "Natto", done: false },
          { id: "g3", text: "Spinach", done: false },
          { id: "g4", text: "Soy milk", done: false },
          { id: "g5", text: "Brown rice", done: false },
          { id: "g6", text: "Bananas", done: false },
        ],
      },
      {
        id: "l-content", name: "Content ideas", items: [
          { id: "c1", text: "A week of vegetarian meals in Tokyo under ¥1,000", done: false },
          { id: "c2", text: "How I plan my week in 10 minutes", done: false },
          { id: "c3", text: "Small talk that actually works at meetups", done: false },
        ],
      },
      {
        id: "l-network", name: "Network Lab", items: [
          { id: "nl1", text: "Shortlist speakers for next session", done: false },
          { id: "nl2", text: "Send recap to members", done: false },
          { id: "nl3", text: "Collect feedback form answers", done: false },
        ],
      },
    ],
  };
}
