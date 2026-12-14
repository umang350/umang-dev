import React from "react";

// Plain HTML form: posts to /api/dash/login, which redirects back here.
export default function Login({ error }: { error: boolean }) {
  return (
    <main className="dash flex min-h-screen items-center justify-center bg-dash-blue px-5 text-dash-cream antialiased">
      <form method="post" action="/api/dash/login" className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="font-dash-display text-[clamp(64px,18vw,112px)] uppercase leading-[0.85]">Private</h1>
        <label htmlFor="dash-password" className="text-sm text-dash-cream/80">Password</label>
        <input id="dash-password" name="password" type="password" autoComplete="current-password" required autoFocus
          aria-invalid={error || undefined} aria-describedby={error ? "dash-error" : undefined}
          className="w-full rounded-2xl border-2 border-dash-cream/30 bg-white/10 px-4 py-3 text-base text-dash-cream placeholder:text-dash-cream/50 focus:border-dash-cream" />
        {error && <p id="dash-error" role="alert" className="font-semibold text-dash-amber">Wrong password.</p>}
        <button type="submit" style={{ transform: "rotate(-2deg)" }}
          className="mt-2 self-start rounded-full bg-dash-cream px-8 py-3 font-dash-display text-2xl uppercase leading-none text-dash-navy shadow-[0_10px_24px_rgba(0,10,60,0.3)] transition-transform hover:-translate-y-1 hover:!rotate-0">
          Enter
        </button>
      </form>
    </main>
  );
}
