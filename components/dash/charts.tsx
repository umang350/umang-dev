import React, { useState } from "react";
import { cx } from "./ui";

export type Col = { key: string; label: string; short: string; value: number | null };

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => n <= x) ?? 10;
  return step * p;
}

const compact = (v: number) => (v >= 10000 ? `${Math.round(v / 1000)}K` : v >= 1000 ? v.toLocaleString() : String(Math.round(v * 100) / 100));

/**
 * Single-series column chart. One hue (sky), today's column in amber, a
 * dashed goal line with its name and number, a tooltip on hover and on
 * keyboard focus (arrow keys), and a table view for every value.
 */
export function Columns({ title, data, target, fmt, highlight, empty, height = 168 }: {
  title: string;
  data: Col[];
  target?: { value: number; label: string };
  fmt: (v: number) => string;
  highlight?: string;
  empty?: string;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const values = data.map((d) => d.value).filter((v): v is number => v !== null);
  if (!values.length) {
    return <p className="flex items-center justify-center rounded-2xl bg-black text-sm text-dash-faint" style={{ height }}>{empty ?? "Nothing logged yet."}</p>;
  }
  const max = niceMax(Math.max(target?.value ?? 0, ...values) * 1.08);
  const n = data.length;
  const pct = (v: number) => `${(v / max) * 100}%`;
  const a = active !== null ? data[active] : null;
  const labelIdx = new Set([0, Math.floor((n - 1) / 2), n - 1]);

  return (
    <figure className="m-0">
      <div className="grid grid-cols-[auto_1fr] gap-x-2">
        {/* y ticks */}
        <div className="relative w-10 text-right text-[11px] tabular-nums text-dash-faint" style={{ height }} aria-hidden>
          <span className="absolute right-0 top-0 -translate-y-1/2">{compact(max)}</span>
          <span className="absolute right-0 top-1/2 -translate-y-1/2">{compact(max / 2)}</span>
          <span className="absolute bottom-0 right-0 translate-y-1/2">0</span>
        </div>
        <div
          className="relative rounded-sm"
          style={{ height }}
          tabIndex={0}
          role="group"
          aria-label={`${title}. Use left and right arrow keys to read values.`}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              const step = e.key === "ArrowRight" ? 1 : -1;
              setActive((i) => Math.max(0, Math.min(n - 1, (i ?? (step > 0 ? -1 : n)) + step)));
            } else if (e.key === "Escape") setActive(null);
          }}
          onBlur={() => setActive(null)}
          onMouseLeave={() => setActive(null)}
        >
          {/* gridlines */}
          <div className="absolute inset-x-0 top-0 h-px bg-white/[0.06]" aria-hidden />
          <div className="absolute inset-x-0 top-1/2 h-px bg-white/[0.06]" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-px bg-white/15" aria-hidden />
          {/* bars */}
          <div className="absolute inset-0 flex items-end">
            {data.map((d, i) => (
              <div key={d.key} className="relative flex h-full flex-1 items-end justify-center px-px" onMouseEnter={() => setActive(i)}>
                {d.value === null ? (
                  <span className="mb-[-2px] h-1 w-1 rounded-full bg-white/15" aria-hidden />
                ) : (
                  <span
                    className={cx(
                      "block w-full max-w-[24px] rounded-t-[4px] transition-opacity",
                      d.key === highlight ? "bg-dash-amber" : "bg-dash-sky",
                      active !== null && active !== i && "opacity-50",
                    )}
                    style={{ height: pct(d.value), minHeight: d.value > 0 ? 2 : 0 }}
                  />
                )}
              </div>
            ))}
          </div>
          {/* goal line: over bars */}
          {target && (
            <div className="pointer-events-none absolute inset-x-0" style={{ bottom: pct(target.value) }} aria-hidden>
              <div className="border-t-[1.5px] border-dashed border-dash-muted" />
              <span className="absolute -top-5 right-0 rounded bg-dash-card/90 px-1 text-[11px] font-medium text-dash-muted">{target.label} {fmt(target.value)}</span>
            </div>
          )}
          {/* tooltip */}
          {a && active !== null && (
            <div
              role="status"
              className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-dash-cream px-3 py-2 text-dash-navy shadow-xl"
              style={{ left: `${Math.min(88, Math.max(12, ((active + 0.5) / n) * 100))}%`, bottom: `calc(${a.value === null ? "0%" : pct(a.value)} + 10px)` }}
            >
              <span className="block text-base font-semibold leading-tight">{a.value === null ? "Not logged" : fmt(a.value)}</span>
              <span className="block text-xs opacity-75">{a.label}</span>
            </div>
          )}
        </div>
        <div />
        <div className="relative mt-1.5 h-4 text-[11px] text-dash-faint" aria-hidden>
          {data.map((d, i) => labelIdx.has(i) && (
            <span key={d.key} className={cx("absolute", i === 0 ? "left-0" : i === n - 1 ? "right-0" : "-translate-x-1/2")} style={i !== 0 && i !== n - 1 ? { left: `${((i + 0.5) / n) * 100}%` } : undefined}>
              {d.short}
            </span>
          ))}
        </div>
      </div>
      <details className="mt-2 text-xs text-dash-faint">
        <summary className="cursor-pointer select-none py-1 hover:text-dash-muted">Show as table</summary>
        <table className="mt-2 w-full text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead><tr className="text-dash-faint"><th className="py-1 font-medium">Date</th><th className="py-1 text-right font-medium">Value</th></tr></thead>
          <tbody className="tabular-nums text-dash-muted">
            {[...data].reverse().map((d) => (
              <tr key={d.key} className="border-t border-white/5"><td className="py-1">{d.label}</td><td className="py-1 text-right">{d.value === null ? "–" : fmt(d.value)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export function StatTile({ label, value, delta, note }: { label: string; value: string; delta?: { text: string; good: boolean | null }; note?: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[24px] bg-dash-card p-5 ring-1 ring-white/5">
      <span className="text-sm text-dash-muted">{label}</span>
      <span className="text-[34px] font-semibold leading-none tracking-tight text-dash-text">{value}</span>
      {delta && (
        <span className={cx("text-xs font-medium", delta.good === null ? "text-dash-faint" : delta.good ? "text-dash-amber" : "text-dash-muted")}>
          {delta.good === null ? "" : delta.good ? "▲ " : "▼ "}{delta.text}
        </span>
      )}
      {note && <span className="text-xs text-dash-faint">{note}</span>}
    </div>
  );
}
