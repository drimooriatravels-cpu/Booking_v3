import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { formatBytes, storageStatus, type StorageLevel } from "@/lib/admin/format";
import type { StorageUsage } from "@/lib/admin/types";

/** Shared class names for the admin pages, so every screen looks and behaves the same. */

const focus = "outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25";
const base = `inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

export const ui = {
  /** Input look without padding or border colour, for inputs that need their own (icons, error state). */
  inputBare: "block w-full rounded-lg border bg-white text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:ring-4",
  input:
    "block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10",
  btnPrimary: `${base} rounded-lg bg-blue-600 px-4 py-2 text-sm text-white shadow-sm hover:bg-blue-700`,
  btnSecondary: `${base} rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50`,
  btnGhost: `${base} rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900`,
  btnSmall: `${base} rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50`,
  iconBtn: `${base} rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900`,
  card: "rounded-2xl border border-slate-200/80 bg-white shadow-xs",
  badge: "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
};

export function BrandMark({ className = "h-9 w-9 text-base" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid flex-none place-items-center rounded-xl bg-linear-to-br from-blue-600 to-teal-400 font-bold text-white shadow-sm ring-1 ring-black/5 ${className}`}
    >
      D
    </span>
  );
}

const meterTone: Record<StorageLevel, { bar: string; text: string }> = {
  ok: { bar: "bg-blue-600", text: "text-slate-500" },
  warn: { bar: "bg-amber-500", text: "text-amber-700" },
  critical: { bar: "bg-red-500", text: "text-red-700" },
  full: { bar: "bg-red-600", text: "text-red-700" },
};

/** A bar showing how full Supabase Storage is. */
export function StorageMeter({ usage, compact = false }: { usage: StorageUsage; compact?: boolean }) {
  const s = storageStatus(usage);
  const tone = meterTone[s.level];
  return (
    <div>
      <div
        role="meter"
        aria-label="Photo storage used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={s.percent}
        className={`overflow-hidden rounded-full bg-slate-100 ${compact ? "h-1.5" : "h-2"}`}
      >
        <div className={`h-full rounded-full transition-all ${tone.bar}`} style={{ width: `${Math.max(s.percent, s.ratio > 0 ? 2 : 0)}%` }} />
      </div>
      <p className={`mt-1.5 flex justify-between gap-2 text-xs ${tone.text}`}>
        <span>
          {formatBytes(usage.used)} of {formatBytes(usage.limit)} used
        </span>
        <span className="font-medium">{s.level === "full" ? "Full" : `${formatBytes(s.left)} left`}</span>
      </p>
    </div>
  );
}

/** Warning shown at the top of the admin pages when storage is getting full. */
export function StorageAlert({ usage }: { usage: StorageUsage }) {
  const s = storageStatus(usage);
  if (s.level === "ok") return null;
  const severe = s.level !== "warn";
  const title =
    s.level === "full"
      ? "Photo storage is full. New photos can't be uploaded."
      : s.level === "critical"
        ? `Photo storage is almost full (${s.percent}%). Only ${formatBytes(s.left)} is left.`
        : `Photo storage is getting full (${s.percent}%). ${formatBytes(s.left)} is left.`;
  return (
    <div
      role={severe ? "alert" : "status"}
      className={`flex gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${severe ? "bg-red-50 text-red-800 ring-red-200" : "bg-amber-50 text-amber-900 ring-amber-200"}`}
    >
      <ExclamationTriangleIcon className={`h-5 w-5 flex-none ${severe ? "text-red-500" : "text-amber-500"}`} />
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-0.5 opacity-80">Delete photos you no longer use in the Supabase dashboard, or upgrade the Supabase plan for more space.</p>
      </div>
    </div>
  );
}
