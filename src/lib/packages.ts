import { cache } from "react";
import type { ImageCredit, PackageExtras, TravelPackage } from "@/types/packages";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import packageExtras from "@/data/packageExtras.json";

const extrasById = packageExtras as Record<string, PackageExtras>;

/** Parse package duration to a fixed day count (e.g. "5 Days" -> 5, "10 Days / 9 Nights" -> 10, "4-6 Days" -> 5). */
export function getDayCountFromDuration(duration: string): number {
  const s = String(duration).trim();
  const singleMatch = s.match(/^(\d+)\s*Days?(\s*\/\s*\d+\s*Nights?)?$/i);
  if (singleMatch) {
    const n = parseInt(singleMatch[1], 10);
    return Number.isFinite(n) && n >= 1 ? n : 3;
  }
  switch (s) {
    case "1-3 Days":
      return 3;
    case "4-6 Days":
      return 5;
    case "7-10 Days":
      return 8;
    case "10+ Days":
      return 10;
    default:
      return 3;
  }
}

type DbImageCredit = {
  author: string;
  license: string;
  license_url?: string;
  source?: string;
};

type DbDestinationDetail = {
  name: string;
  description: string;
  image_url: string;
  credit?: DbImageCredit | null;
};

type DbDestinationDay = {
  day: number;
  name: string;
};

type DbRouteDay = {
  day: number;
  day_to?: number | null;
  name: string;
  image_url: string;
  description: string;
  overnight?: string | null;
  accommodation?: string | null;
  meal_plan?: string | null;
  travel_time?: string | null;
  transport_mode?: string | null;
  credit?: DbImageCredit | null;
  activities?: string[] | null;
  highlights?: string[] | null;
  gallery?: { url: string; caption?: string | null; credit?: DbImageCredit | null }[] | null;
};

function nonEmptyStrings(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = v.filter((s): s is string => typeof s === "string" && s.trim() !== "");
  return out.length ? out : undefined;
}

type DbPackage = {
  id: string;
  title: string;
  description: string;
  image_url: string;
  package_type: string;
  destinations: string[];
  duration: string;
  price: number;
  rating: number;
  best_for: string[];
  highlights: string[];
  gallery_urls?: string[] | null;
  destination_details?: DbDestinationDetail[] | null;
  destination_days?: DbDestinationDay[] | null;
  route_days?: DbRouteDay[] | null;
};

function mapCredit(c: DbImageCredit | null | undefined): ImageCredit | undefined {
  if (!c || typeof c.author !== "string" || typeof c.license !== "string") return undefined;
  return { author: c.author, license: c.license, licenseUrl: c.license_url, source: c.source };
}

function mapRowToPackage(row: DbPackage): TravelPackage {
  const destDetails = row.destination_details;
  const destDays = row.destination_days;
  const routeDaysRaw = row.route_days;
  const destinations = row.destinations as TravelPackage["destinations"];
  const destinationDays =
    Array.isArray(destDays) && destDays.length > 0
      ? destDays
          .filter((d) => typeof d.day === "number" && typeof d.name === "string")
          .map((d) => ({ name: d.name, day: Number(d.day) }))
      : undefined;
  const routeDays =
    Array.isArray(routeDaysRaw) && routeDaysRaw.length > 0
      ? routeDaysRaw
          .filter((r) => typeof r.day === "number" && typeof r.name === "string")
          .map((r) => ({
            day: Number(r.day),
            dayTo: typeof r.day_to === "number" && r.day_to > r.day ? r.day_to : undefined,
            name: String(r.name),
            imageUrl: typeof r.image_url === "string" && r.image_url.trim() ? r.image_url : "https://picsum.photos/seed/route/1200/800",
            description: typeof r.description === "string" && r.description.trim() ? r.description : "A day on your route. Explore at your own pace.",
            overnight: typeof r.overnight === "string" && r.overnight.trim() ? r.overnight : undefined,
            accommodation: typeof r.accommodation === "string" && r.accommodation.trim() ? r.accommodation : undefined,
            mealPlan: typeof r.meal_plan === "string" && r.meal_plan.trim() ? r.meal_plan : undefined,
            travelTime: typeof r.travel_time === "string" && r.travel_time.trim() ? r.travel_time : undefined,
            transportMode: typeof r.transport_mode === "string" && r.transport_mode.trim() ? r.transport_mode : undefined,
            credit: mapCredit(r.credit),
            activities: nonEmptyStrings(r.activities),
            highlights: nonEmptyStrings(r.highlights),
            gallery: Array.isArray(r.gallery)
              ? r.gallery
                  .filter((g) => g && typeof g.url === "string" && g.url.trim())
                  .map((g) => ({
                    url: g.url,
                    caption: typeof g.caption === "string" && g.caption.trim() ? g.caption : undefined,
                    credit: mapCredit(g.credit),
                  }))
              : undefined,
          }))
      : undefined;
  const imageCredits: Record<string, ImageCredit> = {};
  for (const d of [...(Array.isArray(destDetails) ? destDetails : []), ...(Array.isArray(routeDaysRaw) ? routeDaysRaw : [])]) {
    const credit = mapCredit(d.credit);
    if (credit && typeof d.image_url === "string") imageCredits[d.image_url] = credit;
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    imageUrl: row.image_url,
    packageType: row.package_type as TravelPackage["packageType"],
    destinations,
    duration: row.duration as TravelPackage["duration"],
    price: Number(row.price),
    rating: Number(row.rating),
    bestFor: row.best_for as TravelPackage["bestFor"],
    highlights: row.highlights ?? [],
    galleryUrls:
      Array.isArray(row.gallery_urls) && row.gallery_urls.length > 0
        ? row.gallery_urls
        : undefined,
    destinationDetails:
      Array.isArray(destDetails) && destDetails.length > 0
        ? destDetails.map((d) => ({
            name: d.name,
            description: d.description,
            imageUrl: d.image_url,
            credit: mapCredit(d.credit),
          }))
        : undefined,
    destinationDays: destinationDays?.length ? destinationDays : undefined,
    routeDays: routeDays?.length ? routeDays : undefined,
    imageCredits: Object.keys(imageCredits).length > 0 ? imageCredits : undefined,
    extras: extrasById[row.id],
  };
}

/**
 * Fetch all packages from Supabase (for packages list and home page).
 * Returns empty array if table missing or env not set.
 */
export async function getPackages(): Promise<TravelPackage[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return [];
  }
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("packages")
      .select("*")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      console.error("[getPackages]", error);
      return [];
    }

    return (data ?? []).map((row) => mapRowToPackage(row as DbPackage));
  } catch (err) {
    console.error("[getPackages]", err);
    return [];
  }
}

/**
 * Get unique destination names from a list of packages, sorted alphabetically.
 * Use for hero search destination dropdown and filters.
 */
/**
 * The fields package cards, filters and search need, for passing to client components on
 * list pages. The full package (itinerary days, gallery, per-stop details, extras, every photo
 * credit) is ~30 KB each; sending all of them inflated the home and /packages HTML to ~2 MB.
 * Detail pages load the full package themselves.
 */
export function toPackageSummary(pkg: TravelPackage): TravelPackage {
  const summary: TravelPackage = {
    id: pkg.id,
    title: pkg.title,
    description: pkg.description,
    imageUrl: pkg.imageUrl,
    packageType: pkg.packageType,
    destinations: pkg.destinations,
    duration: pkg.duration,
    price: pkg.price,
    rating: pkg.rating,
    bestFor: pkg.bestFor,
    highlights: pkg.highlights,
  };
  const coverCredit = pkg.imageCredits?.[pkg.imageUrl];
  if (coverCredit) summary.imageCredits = { [pkg.imageUrl]: coverCredit };
  return summary;
}

export function getUniqueDestinations(packages: TravelPackage[]): string[] {
  const set = new Set<string>();
  for (const pkg of packages) {
    if (Array.isArray(pkg.destinations)) {
      for (const d of pkg.destinations) if (typeof d === "string" && d.trim()) set.add(d.trim());
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Get unique package type names from a list of packages, sorted alphabetically.
 * Use for hero search package type dropdown and filters.
 */
export function getUniquePackageTypes(packages: TravelPackage[]): string[] {
  const set = new Set<string>();
  for (const pkg of packages) {
    if (typeof pkg.packageType === "string" && pkg.packageType.trim()) set.add(pkg.packageType.trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export type PopularDestination = {
  name: string;
  country: string;
  imageUrl: string;
  credit?: ImageCredit;
};

/**
 * Build popular destinations with images from package data (destination_details and route_days).
 * Uses first image found per destination name. Limit to top N for the home section.
 */
export function getPopularDestinationsWithImages(
  packages: TravelPackage[],
  limit = 4,
  country = "Sri Lanka"
): PopularDestination[] {
  const byName = new Map<string, { imageUrl: string; credit?: ImageCredit }>();

  for (const pkg of packages) {
    if (Array.isArray(pkg.destinationDetails)) {
      for (const d of pkg.destinationDetails) {
        if (typeof d.name === "string" && d.name.trim() && typeof d.imageUrl === "string" && d.imageUrl.trim()) {
          const key = d.name.trim();
          if (!byName.has(key)) byName.set(key, { imageUrl: d.imageUrl.trim(), credit: d.credit });
        }
      }
    }
    if (Array.isArray(pkg.routeDays)) {
      for (const r of pkg.routeDays) {
        if (typeof r.name === "string" && r.name.trim() && typeof r.imageUrl === "string" && r.imageUrl.trim()) {
          const key = r.name.trim();
          if (!byName.has(key)) byName.set(key, { imageUrl: r.imageUrl.trim(), credit: r.credit });
        }
      }
    }
  }

  const order = ["Sigiriya", "Kandy", "Nuwara Eliya", "Ella", "Galle", "Colombo", "Bentota", "Yala"];
  const sorted = Array.from(byName.entries()).sort(([a], [b]) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  return sorted.slice(0, limit).map(([name, { imageUrl, credit }]) => ({
    name,
    country,
    imageUrl,
    credit,
  }));
}

/**
 * Fetch a single package by id. Returns null if not found.
 * Cached per request, so generateMetadata and the page share one query.
 */
export const getPackageById = cache(async (id: string): Promise<TravelPackage | null> => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("packages")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;
    return mapRowToPackage(data as DbPackage);
  } catch {
    return null;
  }
});
