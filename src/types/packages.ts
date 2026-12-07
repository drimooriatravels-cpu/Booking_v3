/** Package category, e.g. "Classic Round Tour" (from DB package_type). */
export type PackageType = string;

/** Route stop name, e.g. "Kandy" (from DB destinations). */
export type Destination = string;

/** Duration label, e.g. "10 Days / 9 Nights" (from DB duration). */
export type Duration = string;

/** Who the package suits, e.g. "Couples" (from DB best_for). */
export type BestFor = string;

/** Attribution for a photo (stored with each image in destination_details / route_days). */
export interface ImageCredit {
  author: string;
  license: string;
  licenseUrl?: string;
  source?: string;
}

export interface DestinationDetail {
  name: string;
  description: string;
  imageUrl: string;
  credit?: ImageCredit;
}

/** One location with its day number for the route (from DB destination_days or derived from order). */
export interface DestinationWithDay {
  name: string;
  day: number;
}

/** One day in the Locations & route section (from DB route_days). All fields from DB. */
export interface RouteDayFromDb {
  day: number;
  /** Last day when one entry covers several days (e.g. day 2, dayTo 6 = "Days 2–6"). */
  dayTo?: number;
  name: string;
  imageUrl: string;
  description: string;
  /** Where the night is spent, e.g. "Kandy". Empty on the departure day. */
  overnight?: string | null;
  /** e.g. "Thilanka Hotel (4 Hotel)" */
  accommodation?: string | null;
  /** e.g. "Breakfast", "None", "Breakfast & Dinner" */
  mealPlan?: string | null;
  /** e.g. "Airport to Kandy - 3 hours (approx.)" */
  travelTime?: string | null;
  /** e.g. "Private Car (Air Conditioned)" */
  transportMode?: string | null;
  credit?: ImageCredit;
  /** What the day involves, one item per activity. When empty, derived from the description's sentences. */
  activities?: string[];
  /** Package highlights that happen on this day, e.g. "Sigiriya Rock Fortress". */
  highlights?: string[];
  /** Extra photos for the day (the main imageUrl is shown first). */
  gallery?: RouteDayImage[];
}

export interface RouteDayImage {
  url: string;
  /** e.g. "Sigiriya" */
  caption?: string;
  credit?: ImageCredit;
}

/** Package fields with no DB column; from src/data/packageExtras.json. */
export interface PackageExtras {
  tagline?: string;
  durationDays?: number;
  durationNights?: number;
  inclusions?: string[];
  exclusions?: string[];
  bestSeason?: string;
  difficulty?: string;
  priceCurrency?: string;
  priceBasis?: string;
  /** Hand-written SEO overrides; anything left out is generated from the package. */
  seo?: PackageSeo;
  /** Questions and answers shown on the page and sent to Google as FAQPage data. */
  faqs?: { q: string; a: string }[];
  /** Call-to-action button text, e.g. "Customize This Itinerary". */
  cta?: string;
}

export interface PackageSeo {
  /** Page title, ideally under 60 characters. The brand is not appended. */
  title?: string;
  /** Meta description, ideally 140–160 characters. */
  description?: string;
  keywords?: string[];
  /** Social share image URL; defaults to the cover photo. */
  image?: string;
  /** Page heading (H1); defaults to the package title. */
  h1?: string;
}

export interface TravelPackage {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  packageType: PackageType;
  destinations: Destination[];
  duration: Duration;
  price: number; // USD per person; 0 = no set price ("Request a Quote")
  rating: number;
  bestFor: BestFor[];
  highlights: string[];
  /** Gallery images for the detail page. From DB gallery_urls. */
  galleryUrls?: string[];
  /** Per-stop details (image + description) for Locations & route accordion. From DB destination_details. */
  destinationDetails?: DestinationDetail[];
  /** When set (from DB destination_days), each location is shown for a specific day. When empty, derived from destinations order (Day 1, 2, ...). */
  destinationDays?: DestinationWithDay[];
  /** When set (from DB route_days), Locations & route uses only this: one entry per day with name, image, description. */
  routeDays?: RouteDayFromDb[];
  /** Photo credits keyed by image URL (covers the cover image, gallery and route days). */
  imageCredits?: Record<string, ImageCredit>;
  extras?: PackageExtras;
}

export interface PackageFilters {
  searchQuery: string;
  packageTypes: PackageType[];
  destinations: Destination[];
  durations: Duration[];
  priceRange: [number, number];
  bestFor: BestFor[];
  minRating: number;
}


