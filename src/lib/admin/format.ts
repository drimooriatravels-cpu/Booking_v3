import type { StorageUsage } from "./types";

/** Shared by the admin server code and pages (no server-only imports here). */

export const PHOTO_TYPES: Record<string, string> = { "image/webp": ".webp", "image/jpeg": ".jpg", "image/png": ".png" };
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 || Number.isInteger(v) ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

/** At 80% used the admin shows a warning; at 95% it shows an alert. */
export const STORAGE_WARN = 0.8;
export const STORAGE_CRITICAL = 0.95;

export type StorageLevel = "ok" | "warn" | "critical" | "full";

export function storageStatus(u: StorageUsage) {
  const ratio = u.limit > 0 ? u.used / u.limit : 0;
  const left = Math.max(0, u.limit - u.used);
  const level: StorageLevel = left === 0 ? "full" : ratio >= STORAGE_CRITICAL ? "critical" : ratio >= STORAGE_WARN ? "warn" : "ok";
  return { ratio, percent: Math.min(100, Math.round(ratio * 100)), left, level };
}
