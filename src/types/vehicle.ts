import type { ImageCredit } from "@/types/packages";

/** Vehicle class, e.g. "Sedan", "Van", "Minibus" (from DB vehicle_type). */
export type VehicleType = string;

export type TransmissionType = "Automatic" | "Manual";

export type FuelType = "Petrol" | "Diesel" | "Hybrid" | "Electric";

/** Vehicle fields with no DB column; from src/data/vehicleExtras.json. */
export interface VehicleExtras {
  /** Rate includes a chauffeur (car-with-driver service). */
  withDriver?: boolean;
  /** Passenger range, e.g. "5–7". */
  passengers?: string;
  luggage?: string;
  /** Kilometres included per day. */
  kmPerDay?: number;
  /** USD per km over the daily allowance. */
  extraKmRate?: number;
  /** Lower USD daily rate for bookings of at least multiDayMinDays days. */
  multiDayRate?: number;
  multiDayMinDays?: number;
  similarModels?: string[];
  inclusions?: string[];
  exclusions?: string[];
  /** Photo credits keyed by image URL. */
  imageCredits?: Record<string, ImageCredit>;
}

export interface Vehicle {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  vehicleType: VehicleType;
  brand: string;
  model: string;
  year: number;
  transmission: TransmissionType;
  fuelType: FuelType;
  seats: number;
  pricePerDay: number; // USD
  rating: number;
  location: string;
  features: string[];
  isAvailable: boolean;
  /** Gallery images for the vehicle detail page. From DB gallery_urls. */
  galleryUrls?: string[];
  extras?: VehicleExtras;
}

export interface VehicleFilters {
  searchQuery: string;
  vehicleTypes: VehicleType[];
  transmissions: TransmissionType[];
  fuelTypes: FuelType[];
  priceRange: [number, number];
  minSeats: number;
  minRating: number;
  location: string;
}
