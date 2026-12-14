import type { NextApiRequest, NextApiResponse } from "next";
import { clearSessionCookie, setPrivateHeaders } from "../../../lib/dash/auth";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  setPrivateHeaders(res);
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  res.setHeader("Set-Cookie", clearSessionCookie());
  return res.redirect(303, "/dash");
}
