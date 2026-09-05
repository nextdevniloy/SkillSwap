import type { ReactNode } from "react";
import { initials } from "@/lib/format";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`grid h-9 w-9 place-items-center rounded-full ${light ? "bg-ember text-white" : "bg-pine-dark text-paper"}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 8h7a3 3 0 0 1 0 6H9" />
          <path d="M17 16H10a3 3 0 0 1 0-6h5" />
        </svg>
      </span>
      <span className={`font-display text-xl tracking-tight ${light ? "text-white" : "text-ink"}`}>SkillSwap</span>
    </span>
  );
}

export function Avatar({
  name,
  src,
  size = 44,
}: {
  name: string;
  src?: string | null;
  size?: number;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="grid place-items-center rounded-full bg-pine-dark font-semibold text-paper"
      style={{ width: size, height: size, fontSize: size * 0.32 }}
    >
      {initials(name)}
    </span>
  );
}

export function SkillChip({
  name,
  level,
  kind,
}: {
  name: string;
  level?: string;
  kind?: "teach" | "learn";
}) {
  return (
    <span className={`chip ${kind === "teach" ? "chip-teach" : kind === "learn" ? "chip-learn" : ""}`}>
      {name}
      {level ? <span className="opacity-70">· {level}</span> : null}
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5 text-gold" aria-label={`${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i}>{i < rounded ? "★" : "☆"}</span>
      ))}
    </span>
  );
}

export function MatchRing({ score }: { score: number }) {
  return (
    <div
      className="score-ring grid h-16 w-16 place-items-center rounded-full"
      style={{ ["--score" as string]: score }}
    >
      <div className="grid h-12 w-12 place-items-center rounded-full bg-card text-sm font-bold">{score}%</div>
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="card px-8 py-12 text-center">
      <p className="font-display text-2xl">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-ink-soft">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">{label}</p>
      <p className="mt-2 font-display text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-sm text-ink-soft">{hint}</p> : null}
    </div>
  );
}

export function Alert({
  children,
  tone = "ok",
}: {
  children: ReactNode;
  tone?: "ok" | "error" | "warn";
}) {
  const cls =
    tone === "error" ? "bg-red-50 text-red-800" : tone === "warn" ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900";
  return <div className={`rounded-2xl px-4 py-3 text-sm ${cls}`}>{children}</div>;
}
