import { TravelPackage, PackageFilters } from "@/types/packages";

/** Duration filter ranges ("1-3 Days", "4-6 Days", "7-10 Days", "10+ Days") matched by the package's day count. */
const DURATION_RANGES: Record<string, [number, number]> = {
  "1-3 Days": [1, 3],
  "4-6 Days": [4, 6],
  "7-10 Days": [7, 10],
  "10+ Days": [10, Infinity],
};

/** Leading day count of a duration label, e.g. "10 Days / 9 Nights" -> 10. */
export const getDurationDays = (duration: string): number | null => {
  const m = String(duration).match(/^\s*(\d+)\s*Days?/i);
  return m ? parseInt(m[1], 10) : null;
};

const matchesDuration = (duration: string, selected: string[]): boolean => {
  if (selected.includes(duration)) return true;
  const days = getDurationDays(duration);
  if (days == null) return false;
  return selected.some((label) => {
    const range = DURATION_RANGES[label];
    return range ? days >= range[0] && days <= range[1] : false;
  });
};

export const filterPackages = (
  packages: TravelPackage[],
  filters: PackageFilters
): TravelPackage[] => {
  return packages.filter((pkg) => {
    // Search filter (package name, description, destinations, type, highlights)
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase().trim();
      const matchesSearch =
        pkg.title.toLowerCase().includes(query) ||
        pkg.description.toLowerCase().includes(query) ||
        pkg.destinations.some((dest) =>
          dest.toLowerCase().includes(query)
        ) ||
        pkg.packageType.toLowerCase().includes(query) ||
        pkg.highlights.some((highlight) =>
          highlight.toLowerCase().includes(query)
        );

      if (!matchesSearch) return false;
    }

    // Package type filter
    if (
      filters.packageTypes.length > 0 &&
      !filters.packageTypes.includes(pkg.packageType)
    ) {
      return false;
    }

    // Destinations filter
    if (filters.destinations.length > 0) {
      const hasMatchingDestination = pkg.destinations.some((dest) =>
        filters.destinations.includes(dest)
      );
      if (!hasMatchingDestination) return false;
    }

    // Duration filter
    if (
      filters.durations.length > 0 &&
      !matchesDuration(pkg.duration, filters.durations)
    ) {
      return false;
    }

    // Price range filter (packages priced on request match any range)
    if (pkg.price > 0 && (pkg.price < filters.priceRange[0] || pkg.price > filters.priceRange[1])) {
      return false;
    }

    // Best for filter
    if (filters.bestFor.length > 0) {
      const hasMatchingBestFor = pkg.bestFor.some((bf) =>
        filters.bestFor.includes(bf)
      );
      if (!hasMatchingBestFor) return false;
    }

    // Rating filter
    if (pkg.rating < filters.minRating) {
      return false;
    }

    return true;
  });
};


