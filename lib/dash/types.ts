// Shapes of everything the dashboard stores. Version 1 keeps all of it in
// localStorage (see store.ts); these types are the contract a database would
// implement later.

export type WidgetId = "sleep" | "food" | "move" | "supplements" | "sugar" | "joy" | "stars" | "dump";
export type Status = "Getting there" | "On track" | "Done";
export type Activity = "gym" | "stretch" | "quick" | "walk";
// A habit can be ticked by hand, or follow a widget automatically.
export type HabitLink = "none" | "workout" | "stretch" | "water" | "sugar" | "phone";

export type Goals = {
  sleepMin: number;
  sleepMax: number;
  waterL: number;
  glassL: number;
  bottleL: number;
  workoutsPerWeek: number;
  steps: number;
};

export type Settings = {
  name: string;
  greeting: string; // "" = pick by time of day
  city: string;
  timezone: string;
  goals: Goals;
  widgetOrder: WidgetId[];
  joyPrompts: string[];
  weekGoals: string[];
  birth: { date: string; time: string; city: string };
};

export type Day = {
  date: string; // YYYY-MM-DD in the dashboard's timezone
  bedtime: string; // HH:MM
  wake: string; // HH:MM
  phoneAway: boolean;
  water: number[]; // each entry is one log in litres, so Undo pops the last
  meals: string;
  steps: number;
  activities: Activity[];
  supplementsDone: string[];
  joyIndex: number;
  joyDone: boolean;
  sugarFree: boolean | null;
  habitsDone: string[]; // manual ticks, by habit id
  dumped: boolean;
};

export type Habit = { id: string; name: string; link: HabitLink };
export type Supplement = { id: string; name: string; note: string };
// date is the day the task belongs to; anytime marks "some time this week"
// tasks, which are dated to the Monday of their week.
export type Task = { id: string; text: string; date: string; scope: "today" | "week"; done: boolean; anytime?: boolean; goalId?: string };

export type GoalArea = "content" | "community" | "fitness" | "money" | "life";
// Where a goal's number comes from: typed in, counted from logged workouts,
// or the latest Instagram follower count you logged.
export type GoalSource = "manual" | "workouts" | "instagram";
export type Goal = {
  id: string;
  title: string;
  area: GoalArea;
  due: string; // YYYY-MM-DD or ""
  metric: { source: GoalSource; current: number; target: number; unit: string; start: string };
  milestones: { id: string; text: string; done: boolean }[];
};
export type Note = { id: string; title: string; body: string; updatedAt: number };
export type ListItem = { id: string; text: string; done: boolean };
export type List = { id: string; name: string; items: ListItem[] };

export type DashData = {
  version: 1;
  settings: Settings;
  days: Record<string, Day>;
  habits: Habit[];
  supplements: Supplement[];
  tasks: Task[];
  notes: Note[];
  lists: List[];
  goals: Goal[];
  igLog: { date: string; followers: number }[];
};

export const WIDGET_LABELS: Record<WidgetId, string> = {
  sleep: "Sleep",
  food: "Food & water",
  move: "Move my body",
  supplements: "Supplements",
  sugar: "Sugar-free streak",
  joy: "New & joy",
  stars: "Your stars",
  dump: "Brain-dump",
};
