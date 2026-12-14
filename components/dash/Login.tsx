import React from "react";

// Plain HTML form: posts to /api/dash/login, which redirects back here.
export default function Login({ error }: { error: boolean }) {
  return (
    <main className="dash flex min-h-screen items-center justify-center bg-dash-bg px-5 text-dash-text antialiased">
      <form method="post" action="/api/dash/login" className="flex w-full max-w-xs flex-col gap-3">
        <h1 className="text-lg font-semibold">Private</h1>
        <label htmlFor="dash-password" className="text-sm text-dash-muted">Password</label>
        <input id="dash-password" name="password" type="password" autoComplete="current-password" required autoFocus
          aria-invalid={error || undefined} aria-describedby={error ? "dash-error" : undefined}
          className="w-full rounded-xl border border-dash-line bg-dash-card px-3 py-2.5 text-base text-dash-text focus:border-dash-accent/60" />
        {error && <p id="dash-error" role="alert" className="text-sm text-[#f0a8a8]">Wrong password.</p>}
        <button type="submit" className="mt-1 min-h-[44px] rounded-xl bg-dash-accent font-medium text-dash-ink transition active:scale-[0.98]">Enter</button>
      </form>
    </main>
  );
}
