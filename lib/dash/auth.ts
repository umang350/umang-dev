// Server-only helpers for the private /dash page.
//
// The session is a signed, httpOnly cookie: "<expiresAtMs>.<hmac>". The HMAC
// key is derived from DASH_PASSWORD (plus DASH_SECRET if set), so changing the
// password signs every existing session out. Nothing about the session is
// stored on the server.
import { createHmac, timingSafeEqual } from "crypto";
import type { IncomingMessage, ServerResponse } from "http";

export const COOKIE_NAME = "dash_session";
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days

function key(): string | null {
  const pw = process.env.DASH_PASSWORD;
  if (!pw) return null;
  return `dash:v1:${pw}:${process.env.DASH_SECRET ?? ""}`;
}

function sign(payload: string, k: string): string {
  return createHmac("sha256", k).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  // Compare equal-length buffers so the comparison time doesn't leak length.
  if (ab.length !== bb.length) {
    timingSafeEqual(ab, ab);
    return false;
  }
  return timingSafeEqual(ab, bb);
}

export function passwordMatches(input: unknown): boolean {
  const pw = process.env.DASH_PASSWORD;
  if (!pw || typeof input !== "string" || input.length > 512) return false;
  // Hash both sides so the comparison is constant-length.
  const h = (s: string) => createHmac("sha256", "dash:pw").update(s).digest("hex");
  return safeEqual(h(input), h(pw));
}

export function createSessionCookie(): string {
  const k = key();
  if (!k) throw new Error("DASH_PASSWORD is not set");
  const exp = String(Date.now() + MAX_AGE_S * 1000);
  return serialize(`${exp}.${sign(exp, k)}`, MAX_AGE_S);
}

export function clearSessionCookie(): string {
  return serialize("", 0);
}

function serialize(value: string, maxAge: number): string {
  const parts = [
    `${COOKIE_NAME}=${value}`,
    "Path=/",
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

function readCookie(req: IncomingMessage, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export function isAuthed(req: IncomingMessage): boolean {
  const k = key();
  if (!k) return false;
  const raw = readCookie(req, COOKIE_NAME);
  if (!raw) return false;
  const dot = raw.indexOf(".");
  if (dot === -1) return false;
  const exp = raw.slice(0, dot);
  const mac = raw.slice(dot + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(mac, sign(exp, k));
}

// Headers every /dash response carries: never cache, never index, never
// leak the URL as a referrer.
export function setPrivateHeaders(res: ServerResponse) {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Referrer-Policy", "no-referrer");
}
