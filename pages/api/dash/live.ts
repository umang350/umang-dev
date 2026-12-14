import type { NextApiRequest, NextApiResponse } from "next";
import { isAuthed, setPrivateHeaders } from "../../../lib/dash/auth";
import { getWeather } from "../../../lib/dash/server/weather";
import { getCalendar } from "../../../lib/dash/server/calendar";
import { getCreator } from "../../../lib/dash/server/creator";
import type { Live } from "../../../lib/dash/live";

// Live data for the dashboard: weather, calendar and creator stats. Fetched
// here on the server, so the browser only ever talks to umang.dev.
export default async function handler(req: NextApiRequest, res: NextApiResponse<Live | { error: string }>) {
  setPrivateHeaders(res);
  if (!isAuthed(req)) return res.status(401).json({ error: "Not signed in" });
  const [weather, calendar, creator] = await Promise.allSettled([getWeather(), getCalendar(), getCreator()]);
  for (const r of [weather, calendar, creator]) if (r.status === "rejected") console.warn("[dash] live data:", String(r.reason));
  res.status(200).json({
    weather: weather.status === "fulfilled" ? weather.value : null,
    calendar: calendar.status === "fulfilled" ? calendar.value : { configured: true, events: [], error: "Calendar couldn't be read." },
    creator: creator.status === "fulfilled" ? creator.value : null,
  });
}
