import { useEffect, useState } from "react";
import type { Live } from "./live";

// Loads weather, calendar and creator stats from /api/dash/live (same
// origin; the server does the outside calls). Refreshes every 10 minutes
// and when the tab comes back into view.
export function useLive() {
  const [live, setLive] = useState<Live | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    let last = 0;
    const load = async () => {
      last = Date.now();
      try {
        const r = await fetch("/api/dash/live", { credentials: "same-origin" });
        if (r.status === 401) { window.location.reload(); return; }
        if (!r.ok) throw new Error(String(r.status));
        const j = (await r.json()) as Live;
        if (alive) { setLive(j); setFailed(false); }
      } catch {
        if (alive) setFailed(true);
      }
    };
    load();
    const id = window.setInterval(load, 10 * 60_000);
    const onVis = () => { if (document.visibilityState === "visible" && Date.now() - last > 60_000) load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return { live, failed };
}
