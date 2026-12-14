import type { NextApiRequest, NextApiResponse } from "next";
import { createSessionCookie, passwordMatches, setPrivateHeaders } from "../../../lib/dash/auth";

// Form POST from the /dash login screen. Works without JavaScript: answers
// with a redirect back to /dash, with ?e=1 when the password is wrong.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setPrivateHeaders(res);
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  const password = typeof req.body === "object" && req.body ? req.body.password : undefined;
  if (!passwordMatches(password)) {
    if (!process.env.DASH_PASSWORD) console.warn("[dash] DASH_PASSWORD is not set; every login is refused.");
    // Slow down guessing a little.
    await new Promise((r) => setTimeout(r, 700));
    return res.redirect(303, "/dash?e=1");
  }
  res.setHeader("Set-Cookie", createSessionCookie());
  return res.redirect(303, "/dash");
}
