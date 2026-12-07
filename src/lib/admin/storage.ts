import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { StorageUsage } from "./types";

/**
 * Supabase's API does not report the plan's storage quota, only the files stored.
 * So usage is the total size of every file in every bucket, and the limit comes from
 * SUPABASE_STORAGE_LIMIT_MB (default 1024 MB, the Free plan's 1 GB).
 */
const DEFAULT_LIMIT_MB = 1024;
const PAGE = 1000;
const CACHE_MS = 60_000;

export function storageLimitBytes(): number {
  const mb = Number(process.env.SUPABASE_STORAGE_LIMIT_MB);
  return Math.round((Number.isFinite(mb) && mb > 0 ? mb : DEFAULT_LIMIT_MB) * 1024 * 1024);
}

type Tally = { bytes: number; files: number };

async function folderSize(bucket: string, prefix: string): Promise<Tally> {
  const storage = getSupabaseAdmin().storage.from(bucket);
  const total: Tally = { bytes: 0, files: 0 };
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await storage.list(prefix, { limit: PAGE, offset });
    if (error) throw new Error(error.message);
    const folders: string[] = [];
    for (const e of data ?? []) {
      if (e.id === null) folders.push(prefix ? `${prefix}/${e.name}` : e.name);
      else {
        total.bytes += Number(e.metadata?.size ?? 0);
        total.files += 1;
      }
    }
    for (const sub of await Promise.all(folders.map((f) => folderSize(bucket, f)))) {
      total.bytes += sub.bytes;
      total.files += sub.files;
    }
    if ((data ?? []).length < PAGE) return total;
  }
}

let cache: { at: number; usage: StorageUsage } | null = null;

/** Space used in Supabase Storage, cached for a minute. */
export async function getStorageUsage({ fresh = false } = {}): Promise<StorageUsage> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.usage;
  const { data: buckets, error } = await getSupabaseAdmin().storage.listBuckets();
  if (error) throw new Error(error.message);
  const tallies = await Promise.all((buckets ?? []).map((b) => folderSize(b.id, "")));
  const usage: StorageUsage = {
    used: tallies.reduce((s, t) => s + t.bytes, 0),
    files: tallies.reduce((s, t) => s + t.files, 0),
    limit: storageLimitBytes(),
  };
  cache = { at: Date.now(), usage };
  return usage;
}

/** Like getStorageUsage, but returns null instead of failing, so the admin pages still load. */
export async function tryGetStorageUsage(): Promise<StorageUsage | null> {
  try {
    return await getStorageUsage();
  } catch (err) {
    console.error("Could not read storage usage:", err);
    return null;
  }
}

/** Count a new upload in the cached total without listing every file again. */
export function recordUpload(bytes: number): StorageUsage | null {
  if (!cache) return null;
  cache.usage = { ...cache.usage, used: cache.usage.used + bytes, files: cache.usage.files + 1 };
  return cache.usage;
}
