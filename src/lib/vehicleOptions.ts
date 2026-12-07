import type { Vehicle } from "@/types/vehicle";

/*
 * Filter-option helpers with no server dependencies, so client components can import them
 * without pulling the Supabase client into the browser bundle. Re-exported from lib/vehicles.
 */

/**
 * Get unique pickup/location names from vehicles, sorted alphabetically.
 * Use for hero Cars tab and vehicles page location filter.
 */
export function getUniqueVehicleLocations(vehicles: Vehicle[]): string[] {
  const set = new Set<string>();
  for (const v of vehicles) {
    if (typeof v.location === "string" && v.location.trim()) set.add(v.location.trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Get unique vehicle types from vehicles, sorted alphabetically.
 * Use for vehicles page filter options from DB.
 */
export function getUniqueVehicleTypes(vehicles: Vehicle[]): string[] {
  const set = new Set<string>();
  for (const v of vehicles) {
    if (typeof v.vehicleType === "string" && v.vehicleType.trim()) set.add(v.vehicleType.trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Get unique transmission types from vehicles, sorted alphabetically.
 */
export function getUniqueTransmissions(vehicles: Vehicle[]): string[] {
  const set = new Set<string>();
  for (const v of vehicles) {
    if (typeof v.transmission === "string" && v.transmission.trim()) set.add(v.transmission.trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Get unique fuel types from vehicles, sorted alphabetically.
 */
export function getUniqueFuelTypes(vehicles: Vehicle[]): string[] {
  const set = new Set<string>();
  for (const v of vehicles) {
    if (typeof v.fuelType === "string" && v.fuelType.trim()) set.add(v.fuelType.trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
