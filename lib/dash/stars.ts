// "Your stars": sun sign from the birth date, worked out locally, plus a
// thought and a lucky moment that change daily. For fun only.

type Sign = { name: string; symbol: string; element: "Fire" | "Earth" | "Air" | "Water"; from: [number, number] };

// Each sign starts on (month, day); the list is in calendar order.
const SIGNS: Sign[] = [
  { name: "Capricorn", symbol: "♑", element: "Earth", from: [1, 1] },
  { name: "Aquarius", symbol: "♒", element: "Air", from: [1, 20] },
  { name: "Pisces", symbol: "♓", element: "Water", from: [2, 19] },
  { name: "Aries", symbol: "♈", element: "Fire", from: [3, 21] },
  { name: "Taurus", symbol: "♉", element: "Earth", from: [4, 20] },
  { name: "Gemini", symbol: "♊", element: "Air", from: [5, 21] },
  { name: "Cancer", symbol: "♋", element: "Water", from: [6, 21] },
  { name: "Leo", symbol: "♌", element: "Fire", from: [7, 23] },
  { name: "Virgo", symbol: "♍", element: "Earth", from: [8, 23] },
  { name: "Libra", symbol: "♎", element: "Air", from: [9, 23] },
  { name: "Scorpio", symbol: "♏", element: "Water", from: [10, 23] },
  { name: "Sagittarius", symbol: "♐", element: "Fire", from: [11, 22] },
  { name: "Capricorn", symbol: "♑", element: "Earth", from: [12, 22] },
];

export function sunSign(birthDate: string): Sign | null {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!m) return null;
  const md = Number(m[1]) * 100 + Number(m[2]);
  let sign = SIGNS[0];
  for (const s of SIGNS) if (md >= s.from[0] * 100 + s.from[1]) sign = s;
  return sign;
}

const THOUGHTS: Record<Sign["element"], string[]> = {
  Fire: [
    "Start the thing before you feel ready. Momentum shows up after you move.",
    "Your energy is high; spend it on one thing, not five.",
    "Say the bold idea out loud today. Someone needs to hear it.",
    "Lead by going first, then make room for others to follow.",
  ],
  Earth: [
    "Small, boring steps compound. Do the next one.",
    "Tidy one corner of your space and your head follows.",
    "Your patience is a strength today. Let the slow thing be slow.",
    "Check the numbers once, then trust them.",
  ],
  Air: [
    "A conversation today opens a door you weren't looking at.",
    "Write the idea down before it floats off.",
    "Ask one more question than feels polite.",
    "Connect two people who should know each other.",
  ],
  Water: [
    "Notice what drains you and do a little less of it.",
    "Your gut read on someone is worth listening to today.",
    "Make time to be quiet; the answer arrives there.",
    "Be gentle with yourself in the evening.",
  ],
};

function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function dailyReading(birthDate: string, dateKey: string) {
  const sign = sunSign(birthDate);
  if (!sign) return null;
  const h = hash(`${dateKey}:${sign.name}`);
  const thoughts = THOUGHTS[sign.element];
  const thought = thoughts[h % thoughts.length];
  // Somewhere between 07:00 and 21:55, on a 5-minute mark.
  const mins = 7 * 60 + ((h >>> 8) % (15 * 12)) * 5;
  const hh = Math.floor(mins / 60);
  const mm = String(mins % 60).padStart(2, "0");
  const moment = `${hh % 12 === 0 ? 12 : hh % 12}:${mm} ${hh < 12 ? "am" : "pm"}`;
  return { sign, thought, moment };
}
