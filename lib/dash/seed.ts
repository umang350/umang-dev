// Defaults for a first visit. Imported only by getServerSideProps in
// pages/dash.tsx, so none of this is in the public JavaScript bundle: it
// reaches the browser only after the password check.
import type { DashData } from "./types";
import { DEFAULT_TZ } from "./time";

export function seedData(): DashData {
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
      { id: "t-seed-2", text: "Film one short for this week", date: "", scope: "today", done: false },
      { id: "t-seed-3", text: "Book the venue for the next Network Lab meetup", date: "", scope: "week", done: false },
    ],
    notes: [
      {
        id: "n-seed-1",
        title: "How this dashboard works",
        body: "Everything here lives in this browser only. Export a backup from Me now and then.\n\nBrain-dump on Today sorts what you type into tasks, notes and lists.",
        updatedAt: 0,
      },
    ],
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
