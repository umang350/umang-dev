import React from "react";
import type { Status } from "../../lib/dash/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function StatusPill({ status }: { status: Status }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        status === "Done" && "bg-dash-amber text-dash-ink",
        status === "On track" && "bg-dash-cream/10 text-dash-cream ring-1 ring-inset ring-dash-cream/30",
        status === "Getting there" && "text-dash-muted ring-1 ring-inset ring-white/10",
      )}
    >
      {status === "Done" && <span aria-hidden>✓</span>}
      {status}
    </span>
  );
}

/** A coach's one-line note, shown at the foot of the widget it watches. */
export function CoachNote({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="mt-auto flex gap-3 rounded-2xl bg-dash-cream/[0.06] p-3.5 ring-1 ring-inset ring-dash-cream/10">
      <span aria-hidden className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-dash-cream font-dash-display text-sm text-dash-navy">
        {name[0]}
      </span>
      <p className="text-sm leading-snug text-dash-cream/90">
        <span className="font-semibold text-dash-cream">{name}</span>{" "}{children}
      </p>
    </div>
  );
}

type CardProps = {
  title: string;
  subtitle?: string;
  status?: Status;
  goal?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
  id?: string;
};

export function Card({ title, subtitle, status, goal, children, className, wide, id }: CardProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cx(
        "flex scroll-mt-28 flex-col gap-4 rounded-[28px] bg-dash-card p-5 ring-1 ring-white/5 sm:p-6",
        wide && "md:col-span-2",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="font-dash-display text-2xl uppercase leading-none tracking-wide text-dash-text">{title}</h2>
          {subtitle && <p className="mt-1.5 text-xs text-dash-faint">{subtitle}</p>}
        </div>
        {status && <StatusPill status={status} />}
      </header>
      {goal && <p className="-mt-2 text-sm text-dash-muted">{goal}</p>}
      {children}
    </section>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "soft" | "primary" | "ghost" | "danger"; pressed?: boolean; small?: boolean };

export function Btn({ variant = "soft", pressed, small, className, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cx(
        "inline-flex select-none items-center justify-center gap-1.5 rounded-xl font-medium transition duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
        small ? "min-h-[34px] px-3 text-xs" : "min-h-[40px] px-3.5 text-sm",
        variant === "primary" && "bg-dash-cream text-dash-navy hover:bg-white",
        variant === "soft" && (pressed ? "bg-dash-amber text-dash-ink" : "bg-dash-raised text-dash-text hover:bg-dash-line"),
        variant === "ghost" && "text-dash-muted hover:bg-dash-raised hover:text-dash-text",
        variant === "danger" && "bg-dash-raised text-[#f0a8a8] hover:bg-[#3a2326]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export const inputClass =
  "w-full rounded-xl border border-dash-line bg-black px-3 py-2 text-base text-dash-text placeholder:text-dash-faint transition focus:border-dash-amber/70 sm:text-sm";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-dash-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-dash-faint">{hint}</span>}
    </label>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
      className="h-2 w-full overflow-hidden rounded-full bg-dash-raised">
      <div className={cx("h-full rounded-full transition-[width] duration-500 ease-out", pct >= 100 ? "bg-dash-amber" : "bg-dash-sky")} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Check({ checked, onChange, label, children }: { checked: boolean; onChange: (v: boolean) => void; label: string; children?: React.ReactNode }) {
  return (
    <label className="flex min-h-[36px] cursor-pointer items-center gap-3 rounded-lg px-1 text-sm text-dash-text">
      <input type="checkbox" className="h-[18px] w-[18px] shrink-0 cursor-pointer" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={children ? undefined : label} />
      <span className={cx("min-w-0 flex-1 transition", checked && "text-dash-faint line-through decoration-dash-faint/60")}>{children ?? label}</span>
    </label>
  );
}

export function ViewHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-dash-display text-[clamp(44px,7vw,80px)] uppercase leading-[0.9] text-dash-text">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-sm text-dash-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

/** A one-line "add" form: input plus button, submits on Enter. */
export function AddRow({ placeholder, label, onAdd, button = "Add" }: { placeholder: string; label: string; onAdd: (text: string) => void; button?: string }) {
  const [v, setV] = React.useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const t = v.trim();
        if (t) { onAdd(t); setV(""); }
      }}
    >
      <input className={inputClass} placeholder={placeholder} aria-label={label} value={v} onChange={(e) => setV(e.target.value)} />
      <Btn type="submit" disabled={!v.trim()}>{button}</Btn>
    </form>
  );
}
