/** Shapes shared by the admin pages (client) and the admin server code. Field names match the DB. */

export type AdminDayPhoto = { url: string; caption: string };

export type AdminDay = {
  day: number;
  day_to: number | null;
  name: string;
  description: string;
  overnight: string;
  accommodation: string;
  meal_plan: string;
  travel_time: string;
  transport_mode: string;
  activities: string[];
  highlights: string[];
  image_url: string;
  gallery: AdminDayPhoto[];
};

/** The parts of a package the admin can edit. */
export type AdminPackage = {
  id: string;
  title: string;
  description: string;
  package_type: string;
  duration: string;
  price: number;
  best_for: string[];
  highlights: string[];
  destinations: string[];
  image_url: string;
  gallery_urls: string[];
  route_days: AdminDay[];
};

export type AdminPackageSummary = {
  id: string;
  title: string;
  package_type: string;
  duration: string;
  price: number;
  image_url: string;
};

export type LibraryPhoto = { name: string; url: string; size: number };

export type SaveResult = { ok: true } | { ok: false, error: string };

/** Supabase Storage space, in bytes. */
export type StorageUsage = { used: number; limit: number; files: number };
