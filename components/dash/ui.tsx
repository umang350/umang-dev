import React from "react";
import type { Status } from "../../lib/dash/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function StatusPill({ status }: { status: Status }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        status === "Done" && "bg-dash-accent/15 text-dash-accent",
        status === "On track" && "border border-dash-line text-dash-text",
        status === "Getting there" && "text-dash-muted",
      )}
    >
      <span
        aria-hidden
        className={cx(
          "h-1.5 w-1.5 rounded-full",
          status === "Done" ? "bg-dash-accent" : status === "On track" ? "bg-dash-text/70" : "bg-dash-faint",
        )}
      />
      {status}
    </span>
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
        "flex flex-col gap-4 rounded-2xl border border-dash-line/70 bg-dash-card p-5",
        wide && "md:col-span-2",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-[15px] font-semibold text-dash-text">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-dash-faint">{subtitle}</p>}
        </div>
        {status && <StatusPill status={status} />}
      </header>
      {goal && <p className="-mt-2 text-xs text-dash-muted">{goal}</p>}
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
        variant === "primary" && "bg-dash-accent text-dash-ink hover:brightness-105",
        variant === "soft" && (pressed ? "bg-dash-accent/15 text-dash-accent ring-1 ring-dash-accent/40" : "bg-dash-raised text-dash-text hover:bg-dash-line"),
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
  "w-full rounded-xl border border-dash-line bg-dash-bg px-3 py-2 text-base text-dash-text placeholder:text-dash-faint transition focus:border-dash-accent/60 sm:text-sm";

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
      <div className="h-full rounded-full bg-dash-accent transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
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
        <h1 className="text-2xl font-semibold tracking-tight text-dash-text">{title}</h1>
        {sub && <p className="mt-1 text-sm text-dash-muted">{sub}</p>}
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
