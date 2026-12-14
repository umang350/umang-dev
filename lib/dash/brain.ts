// Brain-dump sorting. sortBrainDump is the one function the UI calls: today
// it runs a local, rule-based parser; later it can call an AI API instead
// and nothing else has to change. Nothing here leaves the browser.
import { addDays, weekStart, weekdayIndex } from "./time";

export type Bucket = "today" | "week" | "note" | "list";
export type DumpItem = {
  id: string;
  text: string;
  bucket: Bucket;
  date?: string; // for week tasks
  anytime?: boolean; // week task with no particular day
  list?: string; // list name for list items
};
export type DumpContext = { today: string; listNames: string[] };

export async function sortBrainDump(text: string, ctx: DumpContext): Promise<DumpItem[]> {
  return localSort(text, ctx);
}

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TODAY_RE = /\b(today|tonight|this (morning|afternoon|evening)|asap|right now|urgent(ly)?)\b/i;
const TOMORROW_RE = /\b(tomorrow|tmrw|tmr)\b/i;
const WEEKDAY_RE = new RegExp(`\\b(?:on |by |this |next )?(${DAYS.join("|")}|mon|tue|tues|wed|thu|thurs|fri|sat|sun)\\b`, "i");
const WEEK_RE = /\b(this week|later this week|next week|this weekend|on the weekend|weekend|sometime soon|soon)\b/i;
const BUY_RE = /^(buy|get|pick up|grab|restock|need to buy|we need|out of)\b\s*/i;
const GROCERY_RE = /\b(groceries|grocery|supermarket|konbini)\b/i;
const CONTENT_RE = /\b(content idea|reel idea|video idea|post idea|idea for (a |the )?(reel|video|post|short)|(reel|video|post|short) (about|on))\b/i;
const NETWORK_RE = /\bnetwork lab\b/i;
const ACTION_RE = /^(call|email|e-mail|text|message|dm|reply|respond|pay|book|send|finish|fix|write|film|shoot|edit|post|upload|schedule|clean|cook|submit|review|plan|prepare|prep|renew|cancel|order|return|sign|print|check|update|follow up|ring|ask|tell|remind|go to|visit|meet|try|do|make|start|draft|record|research|read|wash|laundry)\b/i;
const NOTE_RE = /^(note|notes|remember|thought|idea|i think|i feel|i realised|i realized|i noticed|maybe|what if|reminder that)\b[:\s-]*/i;

function cleanup(s: string): string {
  const out = s
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,;:.-]+|[\s,;:-]+$/g, "")
    .replace(/\s+([,.!?])/g, "$1")
    .trim();
  return out ? out[0].toUpperCase() + out.slice(1) : out;
}

function chunks(text: string): string[] {
  return text
    .replace(/([.!?])\s+(?=[A-Z0-9])/g, "$1\n")
    .split(/\n+|;\s*/)
    .map((c) => c.replace(/^\s*(?:[-*•·]|\d+[.)]|\[\s?\])\s*/, "").trim())
    .filter((c) => c.replace(/[^\p{L}\p{N}]/gu, "").length >= 2);
}

function nextWeekday(today: string, name: string): string {
  const short = name.toLowerCase().slice(0, 3);
  const target = DAYS.findIndex((d) => d.startsWith(short));
  const diff = (target - weekdayIndex(today) + 7) % 7;
  return addDays(today, diff);
}

export function localSort(text: string, ctx: DumpContext): DumpItem[] {
  const items: DumpItem[] = [];
  const findList = (re: RegExp, fallback: string) =>
    ctx.listNames.find((n) => re.test(n)) ?? fallback;

  chunks(text).forEach((raw, i) => {
    const id = `d${i}`;
    let s = raw;

    // 1. "<list name>: item" or "list: item" goes straight to that list.
    const prefix = /^([^:]{2,30}):\s*(.+)$/.exec(s);
    if (prefix) {
      const named = ctx.listNames.find((n) => n.toLowerCase() === prefix[1].trim().toLowerCase());
      if (named) return items.push({ id, text: cleanup(prefix[2]), bucket: "list", list: named });
    }

    // 2. A day mentioned makes it a task.
    if (TODAY_RE.test(s)) {
      return items.push({ id, text: cleanup(s.replace(TODAY_RE, "")), bucket: "today" });
    }
    if (TOMORROW_RE.test(s)) {
      return items.push({ id, text: cleanup(s.replace(TOMORROW_RE, "")), bucket: "week", date: addDays(ctx.today, 1) });
    }
    const wd = WEEKDAY_RE.exec(s);
    if (wd) {
      const date = nextWeekday(ctx.today, wd[1]);
      return items.push({
        id, text: cleanup(s.replace(WEEKDAY_RE, "")),
        bucket: date === ctx.today ? "today" : "week", date,
      });
    }
    if (WEEK_RE.test(s)) {
      const weekend = /weekend/i.test(s);
      return items.push({
        id, text: cleanup(s.replace(WEEK_RE, "")), bucket: "week",
        date: weekend ? addDays(weekStart(ctx.today), 5) : weekStart(ctx.today),
        anytime: !weekend,
      });
    }

    // 3. Shopping goes to Groceries.
    if (BUY_RE.test(s) || GROCERY_RE.test(s)) {
      s = s.replace(BUY_RE, "").replace(/\b(from|at) the (supermarket|konbini|store)\b/i, "").replace(/^(some|more)\s+/i, "");
      return items.push({ id, text: cleanup(s), bucket: "list", list: findList(/grocer/i, "Groceries") });
    }

    // 4. Content ideas and Network Lab items go to their lists.
    if (CONTENT_RE.test(s)) {
      return items.push({ id, text: cleanup(s.replace(/^(content |reel |video |post )?idea( for (a |the )?(reel|video|post|short))?( about| on)?[:\s-]*/i, "")), bucket: "list", list: findList(/content/i, "Content ideas") });
    }
    if (NETWORK_RE.test(s) && !ACTION_RE.test(s)) {
      return items.push({ id, text: cleanup(s), bucket: "list", list: findList(/network lab/i, "Network Lab") });
    }

    // 5. Things to do are today's tasks; everything else is a note.
    if (NOTE_RE.test(s)) return items.push({ id, text: cleanup(s.replace(NOTE_RE, "")), bucket: "note" });
    if (ACTION_RE.test(s) || /^(need to|have to|must|should|gotta|don't forget to)\b/i.test(s)) {
      return items.push({ id, text: cleanup(s.replace(/^(i )?(need to|have to|must|should|gotta|don't forget to)\s+/i, "")), bucket: "today" });
    }
    items.push({ id, text: cleanup(s), bucket: "note" });
  });

  return items.filter((it) => it.text.length > 0);
}

// Turns a pasted doctor's note into checklist items.
export function parseDoctorNote(text: string): { name: string; note: string }[] {
  const SKIP = /^(dr\.?\s|doctor|patient|name|date|signature|signed|clinic|hospital|tel|phone|fax|address|diagnosis|rx:?$|prescription:?$|notes?:?$|dear|regards|thanks)/i;
  const TIMING = /\b(every )?(morning|evening|night|at night|bedtime|before bed|with (food|meals?|breakfast|lunch|dinner)|after (food|meals?|breakfast|lunch|dinner)|before (food|meals?|breakfast|lunch|dinner)|on an empty stomach|once (a )?daily|twice (a )?daily|three times (a )?daily|daily|once a day|twice a day|every day|weekly|once a week|\d+\s*x\s*(a|per)\s*(day|week))\b/gi;
  const HAS_TIMING = new RegExp(TIMING.source, "i");
  const out: { name: string; note: string }[] = [];
  const lines = text.split(/\n+|;\s*/).flatMap((line) => {
    // "B12, D3, omega-3": short comma-separated names become separate items.
    const pieces = line.split(/,\s*/);
    return pieces.length > 1 && pieces.every((p) => p.trim().split(/\s+/).length <= 3 && !HAS_TIMING.test(p)) ? pieces : [line];
  });
  for (let line of lines) {
    line = line.replace(/^\s*(?:[-*•·]|\d+[.)]|\[\s?\])\s*/, "").replace(/^(take|rx:?|start|continue)\s+/i, "").trim();
    if (!/\p{L}/u.test(line) || line.length > 140 || SKIP.test(line)) continue;
    const timing = (line.match(TIMING) ?? []).map((t) => t.toLowerCase());
    const name = line.replace(TIMING, "").replace(/[\s,.;:-]+$/g, "").replace(/\s{2,}/g, " ").trim();
    if (name.length < 2) continue;
    out.push({ name: name[0].toUpperCase() + name.slice(1), note: timing.join(", ") });
  }
  return out;
}
