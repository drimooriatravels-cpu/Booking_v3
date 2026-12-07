import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { MAX_PHOTO_BYTES, PHOTO_TYPES, formatBytes } from "./format";
import { getStorageUsage, recordUpload } from "./storage";
import type { AdminDay, AdminPackage, AdminPackageSummary, LibraryPhoto } from "./types";

export const BUCKET = "package-images";
/** Every package photo lives in package-images/Packages/Places/<place>/. */
export const PLACES_PREFIX = "Packages/Places";

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []);

type Row = Record<string, unknown>;

function toAdminDay(d: Row): AdminDay {
  return {
    day: Number(d.day),
    day_to: typeof d.day_to === "number" ? d.day_to : null,
    name: str(d.name),
    description: str(d.description),
    overnight: str(d.overnight),
    accommodation: str(d.accommodation),
    meal_plan: str(d.meal_plan),
    travel_time: str(d.travel_time),
    transport_mode: str(d.transport_mode),
    activities: strList(d.activities),
    highlights: strList(d.highlights),
    image_url: str(d.image_url),
    gallery: (Array.isArray(d.gallery) ? (d.gallery as Row[]) : [])
      .filter((g) => g && typeof g.url === "string")
      .map((g) => ({ url: str(g.url), caption: str(g.caption) })),
  };
}

function toAdminPackage(row: Row): AdminPackage {
  return {
    id: str(row.id),
    title: str(row.title),
    description: str(row.description),
    package_type: str(row.package_type),
    duration: str(row.duration),
    price: Number(row.price) || 0,
    best_for: strList(row.best_for),
    highlights: strList(row.highlights),
    destinations: strList(row.destinations),
    image_url: str(row.image_url),
    gallery_urls: strList(row.gallery_urls),
    route_days: (Array.isArray(row.route_days) ? (row.route_days as Row[]) : []).map(toAdminDay),
  };
}

export async function listPackages(): Promise<AdminPackageSummary[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("packages")
    .select("id,title,package_type,duration,price,image_url")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    package_type: r.package_type,
    duration: r.duration,
    price: Number(r.price) || 0,
    image_url: r.image_url,
  }));
}

async function getRow(id: string): Promise<Row | null> {
  const { data, error } = await getSupabaseAdmin().from("packages").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getAdminPackage(id: string): Promise<AdminPackage | null> {
  const row = await getRow(id);
  return row ? toAdminPackage(row) : null;
}

/** Category names in use, for the package type suggestions. */
export async function listPackageTypes(): Promise<string[]> {
  const { data } = await getSupabaseAdmin().from("packages").select("package_type");
  return [...new Set((data ?? []).map((r) => str(r.package_type).trim()).filter(Boolean))].sort();
}

/* ---------------- Photos ---------------- */

export function publicPhotoUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** True for a link to a photo in package-images/Packages/Places/. */
export function isPackagePhotoUrl(url: string): boolean {
  return url.startsWith(publicPhotoUrl(PLACES_PREFIX) + "/");
}

/** A place folder name: letters, spaces, apostrophes and dashes. */
export function isValidPlaceName(name: string): boolean {
  return /^[A-Za-z][A-Za-z '\-]{0,39}$/.test(name);
}

export async function listPlaces(): Promise<string[]> {
  const { data, error } = await getSupabaseAdmin().storage.from(BUCKET).list(PLACES_PREFIX, { limit: 1000, sortBy: { column: "name", order: "asc" } });
  if (error) throw new Error(error.message);
  return (data ?? []).filter((e) => e.id === null).map((e) => e.name);
}

export async function listPlacePhotos(place: string): Promise<LibraryPhoto[]> {
  const { data, error } = await getSupabaseAdmin().storage.from(BUCKET).list(`${PLACES_PREFIX}/${place}`, { limit: 1000, sortBy: { column: "name", order: "asc" } });
  if (error) throw new Error(error.message);
  return (data ?? [])
    .filter((e) => e.id !== null && /\.(webp|jpe?g|png)$/i.test(e.name))
    .map((e) => ({ name: e.name, url: publicPhotoUrl(`${PLACES_PREFIX}/${place}/${e.name}`), size: Number(e.metadata?.size ?? 0) }));
}


/**
 * Uploads a photo to Places/<place>/ under a new, unique name (e.g. "sigiriya-rock-mf3k2a.webp"),
 * so a changed photo never reuses an old link that browsers and the image optimizer have cached.
 */
export async function uploadPhoto(place: string, file: File): Promise<LibraryPhoto> {
  const ext = PHOTO_TYPES[file.type];
  if (!ext) throw new Error("Use a .webp, .jpg or .png photo.");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("The photo is larger than 4 MB. Make it smaller first (aim for under 500 KB).");
  await assertStorageSpace(file.size);
  const base =
    file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "photo";
  const name = `${base}-${Date.now().toString(36)}${ext}`;
  const path = `${PLACES_PREFIX}/${place}/${name}`;
  const { error } = await getSupabaseAdmin()
    .storage.from(BUCKET)
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  recordUpload(file.size);
  return { name, url: publicPhotoUrl(path), size: file.size };
}

/** Refuses an upload that would go over the storage limit. */
async function assertStorageSpace(bytes: number): Promise<void> {
  let usage;
  try {
    usage = await getStorageUsage({ fresh: true });
  } catch (err) {
    // If the usage can't be read, don't block the upload: Supabase still enforces its own quota.
    console.error("Could not check storage space before upload:", err);
    return;
  }
  const left = Math.max(0, usage.limit - usage.used);
  if (bytes > left) {
    throw new Error(
      left === 0
        ? "Photo storage is full. Delete photos you no longer use in Supabase, or upgrade the Supabase plan, then try again."
        : `Not enough storage space: this photo is ${formatBytes(bytes)} but only ${formatBytes(left)} is left. Use a smaller photo, delete unused photos in Supabase, or upgrade the plan.`,
    );
  }
}

/* ---------------- Saving ---------------- */

/** Photo URL → its credit, from every credit stored with a photo in any package. */
async function knownCredits(): Promise<Map<string, unknown>> {
  const { data, error } = await getSupabaseAdmin().from("packages").select("route_days,destination_details");
  if (error) throw new Error(error.message);
  const map = new Map<string, unknown>();
  const add = (url: unknown, credit: unknown) => {
    if (typeof url === "string" && credit && typeof credit === "object" && !map.has(url)) map.set(url, credit);
  };
  for (const r of data ?? []) {
    for (const d of (Array.isArray(r.destination_details) ? r.destination_details : []) as Row[]) add(d.image_url, d.credit);
    for (const d of (Array.isArray(r.route_days) ? r.route_days : []) as Row[]) {
      add(d.image_url, d.credit);
      for (const g of (Array.isArray(d.gallery) ? d.gallery : []) as Row[]) add(g.url, g.credit);
    }
  }
  return map;
}

const clean = (s: unknown, max: number): string => (typeof s === "string" ? s.trim().slice(0, max) : "");
const cleanList = (v: unknown, max: number): string[] =>
  (Array.isArray(v) ? v : []).map((s) => clean(s, max)).filter(Boolean).slice(0, 50);

/**
 * Applies the admin's edits to the stored package. Only the editable fields change: the id,
 * rating, destinations, per-place details and every key the admin does not show are kept.
 * A photo credit stays only while its photo is unchanged.
 */
export async function savePackage(input: AdminPackage): Promise<void> {
  const row = await getRow(input.id);
  if (!row) throw new Error("This package no longer exists.");

  const title = clean(input.title, 120);
  if (!title) throw new Error("The title can't be empty.");
  const description = clean(input.description, 5000);
  if (!description) throw new Error("The description can't be empty.");
  const duration = clean(input.duration, 60);
  if (!duration) throw new Error("The duration can't be empty.");
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000) throw new Error("The price must be a number (0 shows “Request a Quote”).");

  const photo = (url: unknown, where: string): string => {
    const u = clean(url, 600);
    if (!isPackagePhotoUrl(u)) throw new Error(`${where}: choose a photo from the photo library.`);
    return u;
  };
  const image_url = photo(input.image_url, "Cover photo");
  const gallery_urls = (Array.isArray(input.gallery_urls) ? input.gallery_urls : []).map((u, i) => photo(u, `Gallery photo ${i + 1}`));
  if (gallery_urls.length === 0) throw new Error("The gallery needs at least one photo.");

  // Photo credits are stored next to each photo. Reusing a library photo keeps its known credit.
  const credits = await knownCredits();
  const creditFor = (url: string): unknown => credits.get(url) ?? null;

  const storedDays = (Array.isArray(row.route_days) ? row.route_days : []) as Row[];
  const days = Array.isArray(input.route_days) ? input.route_days : [];
  if (days.length !== storedDays.length || days.some((d, i) => Number(d.day) !== Number(storedDays[i].day))) {
    throw new Error("The itinerary days changed while you were editing. Reload the page and try again.");
  }
  const route_days = storedDays.map((stored, i) => {
    const d = days[i];
    const label = `Day ${stored.day}`;
    const name = clean(d.name, 150);
    if (!name) throw new Error(`${label}: the title can't be empty.`);
    const image = photo(d.image_url, `${label} main photo`);
    const gallery = (Array.isArray(d.gallery) ? d.gallery : []).slice(0, 30).map((g, j) => {
      const url = photo(g.url, `${label} extra photo ${j + 1}`);
      return { url, caption: clean(g.caption, 80) || null, credit: creditFor(url) };
    });
    return {
      ...stored,
      name,
      description: clean(d.description, 5000),
      overnight: clean(d.overnight, 80) || null,
      accommodation: clean(d.accommodation, 150) || null,
      meal_plan: clean(d.meal_plan, 150) || null,
      travel_time: clean(d.travel_time, 150) || null,
      transport_mode: clean(d.transport_mode, 150) || null,
      activities: cleanList(d.activities, 300),
      highlights: cleanList(d.highlights, 150),
      image_url: image,
      credit: image === stored.image_url && stored.credit ? stored.credit : creditFor(image),
      gallery,
    };
  });

  const { error } = await getSupabaseAdmin()
    .from("packages")
    .update({
      title,
      description,
      package_type: clean(input.package_type, 60) || str(row.package_type),
      duration,
      price,
      best_for: cleanList(input.best_for, 80),
      highlights: cleanList(input.highlights, 150),
      image_url,
      gallery_urls,
      route_days,
    })
    .eq("id", input.id);
  if (error) throw new Error(error.message);
}
