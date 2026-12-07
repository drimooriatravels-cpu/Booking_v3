"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import Chip from "@mui/material/Chip";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import ToggleButton from "@mui/material/ToggleButton";
import Collapse from "@mui/material/Collapse";
import { ChevronDownIcon, AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { TravelPackageCard, PackageSkeleton } from "@/components/Packages";
import { TravelPackage, Duration } from "@/types/packages";
import { getDurationDays } from "@/utils/filterPackages";

// Filter types for this section
type PackageCategory = "all" | "beach" | "nature" | "corporate" | "honeymoon";
type DurationFilter = "all" | "1-3" | "4-6" | "7+";
type BudgetFilter = "all" | "low" | "medium" | "premium";

interface PopularPackagesSectionProps {
  /** Package data from database (Supabase). No dummy data fallback. */
  packages: TravelPackage[];
  featuredPackageId?: string;
}

// Map package types to our simplified categories
const mapToCategory = (packageType: string): PackageCategory => {
  const type = packageType.toLowerCase();
  if (type.includes("beach")) return "beach";
  if (type.includes("honeymoon") || type.includes("romance") || type.includes("wellness")) return "honeymoon";
  if (type.includes("luxury") || type.includes("short break") || type.includes("transit")) return "corporate";
  return "nature";
};

// Map duration to filter category (by day count, e.g. "10 Days / 9 Nights" -> 7+)
const mapDurationToFilter = (duration: Duration): DurationFilter => {
  if (duration === "1-3 Days") return "1-3";
  if (duration === "4-6 Days") return "4-6";
  const days = getDurationDays(duration);
  if (days != null && days <= 3) return "1-3";
  if (days != null && days <= 6) return "4-6";
  return "7+";
};

// Map price to budget category
const mapPriceToBudget = (price: number): BudgetFilter => {
  if (price <= 800) return "low";
  if (price <= 1500) return "medium";
  return "premium";
};

// Home shows a preview: two full rows on desktop (6 cards; 8 on xl), 6 swipeable cards on mobile.
const DESKTOP_LIMIT = 8;
const DESKTOP_LIMIT_BELOW_XL = 6;
const MOBILE_LIMIT = 6;

// /packages filters that match the home quick filters (so "View all" keeps the selection).
const DURATION_PARAM: Record<Exclude<DurationFilter, "all">, string> = {
  "1-3": "1-3 Days",
  "4-6": "4-6 Days",
  "7+": "7-10 Days,10+ Days",
};
const BUDGET_PARAMS: Record<Exclude<BudgetFilter, "all">, Record<string, string>> = {
  low: { maxPrice: "800" },
  medium: { minPrice: "801", maxPrice: "1500" },
  premium: { minPrice: "1501" },
};

// Render filter row with horizontal scroll on mobile
const FilterScrollContainer: React.FC<{
  children: React.ReactNode;
  label: string;
}> = ({ children, label }) => (
  <div className="w-full">
    <span className="text-xs font-medium text-[#64748B] mb-2 block sm:hidden">
      {label}
    </span>
    <div className="overflow-x-auto scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 sm:overflow-visible">
      <div className="flex items-center gap-2 w-max sm:w-auto sm:flex-wrap sm:justify-center">
        {children}
      </div>
    </div>
  </div>
);

const PopularPackagesSection: React.FC<PopularPackagesSectionProps> = ({
  packages,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<PackageCategory>("all");
  const [durationFilter, setDurationFilter] = useState<DurationFilter>("all");
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [activeScrollIndex, setActiveScrollIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Track scroll position for indicator dots
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollLeft = container.scrollLeft;
      const cardWidth = container.offsetWidth * 0.85 + 16; // 85vw + gap
      const index = Math.round(scrollLeft / cardWidth);
      setActiveScrollIndex(index);
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  // Simulate brief loading state on filter change for smooth UX
  const handleFilterChange = useCallback(
    (
      setter: React.Dispatch<React.SetStateAction<string>>,
      value: string | null
    ) => {
      if (value !== null) {
        setIsLoading(true);
        setter(value);
        setTimeout(() => setIsLoading(false), 150);
      }
    },
    []
  );

  // Memoized filtered packages
  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      if (categoryFilter !== "all") {
        const pkgCategory = mapToCategory(pkg.packageType);
        if (pkgCategory !== categoryFilter) return false;
      }
      if (durationFilter !== "all") {
        const pkgDuration = mapDurationToFilter(pkg.duration);
        if (pkgDuration !== durationFilter) return false;
      }
      // Packages priced on request match any budget.
      if (budgetFilter !== "all" && pkg.price > 0) {
        const pkgBudget = mapPriceToBudget(pkg.price);
        if (pkgBudget !== budgetFilter) return false;
      }
      return true;
    });
  }, [packages, categoryFilter, durationFilter, budgetFilter]);

  // Handle card actions
  const handleFavorite = useCallback(
    (pkg: TravelPackage, isFavorite: boolean) => {
      console.log(`${isFavorite ? "Added" : "Removed"} ${pkg.title} to favorites`);
    },
    []
  );

  // Count active filters
  const activeFilterCount = [
    categoryFilter !== "all",
    durationFilter !== "all",
    budgetFilter !== "all",
  ].filter(Boolean).length;

  const desktopPackages = filteredPackages.slice(0, DESKTOP_LIMIT);
  const mobilePackages = filteredPackages.slice(0, MOBILE_LIMIT);
  const hasMoreOnMobile = filteredPackages.length > MOBILE_LIMIT;

  const viewAllHref = useMemo(() => {
    const params = new URLSearchParams();
    if (categoryFilter !== "all") {
      const types = Array.from(new Set(packages.map((p) => p.packageType))).filter(
        (t) => mapToCategory(t) === categoryFilter
      );
      if (types.length) params.set("types", types.join(","));
    }
    if (durationFilter !== "all") params.set("durations", DURATION_PARAM[durationFilter]);
    if (budgetFilter !== "all") {
      for (const [k, v] of Object.entries(BUDGET_PARAMS[budgetFilter])) params.set(k, v);
    }
    const qs = params.toString();
    return qs ? `/packages?${qs}` : "/packages";
  }, [packages, categoryFilter, durationFilter, budgetFilter]);

  const viewAllLabel =
    activeFilterCount > 0
      ? `View all ${filteredPackages.length} matching package${filteredPackages.length !== 1 ? "s" : ""}`
      : `View all ${packages.length} packages`;


  // Clear all filters
  const clearFilters = () => {
    setCategoryFilter("all");
    setDurationFilter("all");
    setBudgetFilter("all");
  };

  // Chip styles for consistent design system (teal #2DD4BF)
  const chipSx = (isActive: boolean) => ({
    height: { xs: 40, sm: 36 },
    minWidth: 44,
    px: { xs: 1.5, sm: 2 },
    fontSize: { xs: "0.8125rem", sm: "0.875rem" },
    fontWeight: 500,
    borderRadius: "var(--button-radius)",
    transition: "all 200ms ease",
    backgroundColor: isActive ? "#2DD4BF" : "transparent",
    color: isActive ? "#FFFFFF" : "#64748B",
    border: isActive ? "1px solid #2DD4BF" : "1px solid #E2E8F0",
    whiteSpace: "nowrap",
    "&:hover": {
      backgroundColor: isActive ? "#14B8A6" : "#F0FDFA",
      borderColor: isActive ? "#14B8A6" : "#2DD4BF",
      color: isActive ? "#FFFFFF" : "#0D9488",
    },
    "&:focus-visible": {
      outline: "2px solid #2DD4BF",
      outlineOffset: "2px",
    },
  });

  // Toggle button styles (teal #2DD4BF)
  const toggleButtonSx = {
    height: { xs: 40, sm: 36 },
    minWidth: 44,
    px: { xs: 1.5, sm: 2 },
    fontSize: { xs: "0.8125rem", sm: "0.875rem" },
    fontWeight: 500,
    textTransform: "none" as const,
    borderColor: "#E2E8F0",
    color: "#64748B",
    transition: "all 200ms ease",
    whiteSpace: "nowrap",
    borderRadius: "var(--button-radius) !important",
    "&.Mui-selected": {
      backgroundColor: "#2DD4BF",
      color: "#FFFFFF",
      borderColor: "#2DD4BF",
      "&:hover": {
        backgroundColor: "#14B8A6",
      },
    },
    "&:hover": {
      backgroundColor: "#F0FDFA",
      borderColor: "#2DD4BF",
      color: "#0D9488",
    },
    "&:focus-visible": {
      outline: "2px solid #2DD4BF",
      outlineOffset: "2px",
    },
  };

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#FFFFFF]" aria-labelledby="popular-packages-heading">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-6 sm:mb-10">
          <h2
            id="popular-packages-heading"
            className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#0F172A] mb-2 sm:mb-3 tracking-tight"
          >
            Popular Travel Packages
          </h2>
          <p className="text-[#64748B] text-base sm:text-lg max-w-xl mx-auto">
            Handpicked journeys designed for comfort and discovery
          </p>
        </div>

        {/* Empty state: no packages from database */}
        {packages.length === 0 && (
          <div className="text-center py-12 rounded-[var(--radius-md)] bg-slate-50 border border-slate-200">
            <p className="text-slate-600 mb-2">No packages in the database yet.</p>
            <p className="text-sm text-slate-500">
              Add packages in Supabase (run <code className="px-1.5 py-0.5 bg-slate-200 rounded text-xs">supabase/full-schema.sql</code>) or check your connection.
            </p>
            <Link
              href="/packages"
              className="inline-block mt-4 px-4 py-2 text-[#2563EB] font-medium border border-[#2563EB]/50 hover:border-[#2563EB] hover:bg-[#EFF6FF] rounded-[var(--button-radius)] transition-colors"
            >
              View all packages →
            </Link>
          </div>
        )}

        {/* Filters and cards - only when there are packages from database */}
        {packages.length > 0 && (
          <>
        {/* Mobile Filter Toggle Button */}
        <div className="sm:hidden mb-4">
          <button
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            className="w-full flex items-center justify-between px-4 py-3 bg-[#F8FAFC] rounded-[var(--radius)] border border-[#E2E8F0] hover:border-[#2563EB]/40 hover:bg-[#EFF6FF] active:bg-[#E0E7FF] transition-colors"
            aria-expanded={mobileFiltersOpen}
            aria-controls="mobile-filters"
          >
            <div className="flex items-center gap-2">
              <AdjustmentsHorizontalIcon className="w-5 h-5 text-[#64748B]" />
              <span className="font-medium text-[#0F172A]">Filters</span>
              {activeFilterCount > 0 && (
                <span className="px-2 py-0.5 bg-[#2DD4BF] text-white text-xs font-medium rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </div>
            <ChevronDownIcon
              className={`w-5 h-5 text-[#64748B] transition-transform duration-200 ${
                mobileFiltersOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {/* Mobile Filters (Collapsible) */}
        <Collapse in={mobileFiltersOpen} className="sm:hidden">
          <div
            id="mobile-filters"
            className="space-y-4 pb-6 mb-4 border-b border-[#E2E8F0]"
          >
            {/* Package Type */}
            <FilterScrollContainer label="Package Type">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "beach", label: "Beach" },
                  { value: "nature", label: "Nature" },
                  { value: "corporate", label: "Corporate" },
                  { value: "honeymoon", label: "Honeymoon" },
                ] as const
              ).map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  clickable
                  onClick={() =>
                    handleFilterChange(
                      setCategoryFilter as React.Dispatch<React.SetStateAction<string>>,
                      option.value
                    )
                  }
                  sx={chipSx(categoryFilter === option.value)}
                  aria-pressed={categoryFilter === option.value}
                />
              ))}
            </FilterScrollContainer>

            {/* Duration */}
            <FilterScrollContainer label="Duration">
              {(
                [
                  { value: "all", label: "Any" },
                  { value: "1-3", label: "1-3 Days" },
                  { value: "4-6", label: "4-6 Days" },
                  { value: "7+", label: "7+ Days" },
                ] as const
              ).map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  clickable
                  onClick={() =>
                    handleFilterChange(
                      setDurationFilter as React.Dispatch<React.SetStateAction<string>>,
                      option.value
                    )
                  }
                  sx={chipSx(durationFilter === option.value)}
                  aria-pressed={durationFilter === option.value}
                />
              ))}
            </FilterScrollContainer>

            {/* Budget */}
            <FilterScrollContainer label="Budget">
              {(
                [
                  { value: "all", label: "Any" },
                  { value: "low", label: "Budget" },
                  { value: "medium", label: "Mid-Range" },
                  { value: "premium", label: "Premium" },
                ] as const
              ).map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  clickable
                  onClick={() =>
                    handleFilterChange(
                      setBudgetFilter as React.Dispatch<React.SetStateAction<string>>,
                      option.value
                    )
                  }
                  sx={chipSx(budgetFilter === option.value)}
                  aria-pressed={budgetFilter === option.value}
                />
              ))}
            </FilterScrollContainer>

            {/* Clear Filters Button */}
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="w-full py-2.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] border border-[#2563EB] rounded-[var(--button-radius)] transition-colors active:bg-[#E0E7FF]"
              >
                Clear All Filters
              </button>
            )}
          </div>
        </Collapse>

        {/* Desktop/Tablet Filters */}
        <div
          className="hidden sm:flex flex-wrap items-center justify-center gap-4 mb-10"
          role="toolbar"
          aria-label="Package filters"
        >
          {/* Package Type Filter */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by package type"
          >
            {(
              [
                { value: "all", label: "All" },
                { value: "beach", label: "Beach" },
                { value: "nature", label: "Nature" },
                { value: "corporate", label: "Corporate" },
                { value: "honeymoon", label: "Honeymoon" },
              ] as const
            ).map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                clickable
                onClick={() =>
                  handleFilterChange(
                    setCategoryFilter as React.Dispatch<React.SetStateAction<string>>,
                    option.value
                  )
                }
                sx={chipSx(categoryFilter === option.value)}
                aria-pressed={categoryFilter === option.value}
                tabIndex={0}
              />
            ))}
          </div>

          {/* Divider */}
          <div className="w-px h-6 bg-[#E2E8F0]" aria-hidden="true" />

          {/* Duration Filter */}
          <ToggleButtonGroup
            value={durationFilter}
            exclusive
            onChange={(_, value) =>
              handleFilterChange(
                setDurationFilter as React.Dispatch<React.SetStateAction<string>>,
                value
              )
            }
            aria-label="Filter by duration"
            sx={{
              "& .MuiToggleButtonGroup-grouped": {
                borderRadius: "var(--button-radius) !important",
                mx: 0.5,
                border: "1px solid #E2E8F0 !important",
              },
            }}
          >
            <ToggleButton value="all" sx={toggleButtonSx}>
              Any Duration
            </ToggleButton>
            <ToggleButton value="1-3" sx={toggleButtonSx}>
              1-3 Days
            </ToggleButton>
            <ToggleButton value="4-6" sx={toggleButtonSx}>
              4-6 Days
            </ToggleButton>
            <ToggleButton value="7+" sx={toggleButtonSx}>
              7+ Days
            </ToggleButton>
          </ToggleButtonGroup>

          {/* Divider */}
          <div className="w-px h-6 bg-[#E2E8F0]" aria-hidden="true" />

          {/* Budget Filter */}
          <ToggleButtonGroup
            value={budgetFilter}
            exclusive
            onChange={(_, value) =>
              handleFilterChange(
                setBudgetFilter as React.Dispatch<React.SetStateAction<string>>,
                value
              )
            }
            aria-label="Filter by budget"
            sx={{
              "& .MuiToggleButtonGroup-grouped": {
                borderRadius: "var(--button-radius) !important",
                mx: 0.5,
                border: "1px solid #E2E8F0 !important",
              },
            }}
          >
            <ToggleButton value="all" sx={toggleButtonSx}>
              Any Budget
            </ToggleButton>
            <ToggleButton value="low" sx={toggleButtonSx}>
              Budget
            </ToggleButton>
            <ToggleButton value="medium" sx={toggleButtonSx}>
              Mid-Range
            </ToggleButton>
            <ToggleButton value="premium" sx={toggleButtonSx}>
              Premium
            </ToggleButton>
          </ToggleButtonGroup>
        </div>

        {/* Active Filter Count - Desktop */}
        {activeFilterCount > 0 && (
          <div className="hidden sm:flex items-center justify-center gap-2 mb-6">
            <span className="text-sm text-[#64748B]">
              Showing {filteredPackages.length} package
              {filteredPackages.length !== 1 ? "s" : ""}
            </span>
            <button
              onClick={clearFilters}
              className="text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] px-2 py-1 rounded-[var(--button-radius)] transition-colors underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* Mobile Active Filter Badge */}
        {activeFilterCount > 0 && !mobileFiltersOpen && (
          <div className="sm:hidden flex items-center justify-center gap-2 mb-4">
            <span className="text-sm text-[#64748B]">
              {filteredPackages.length} package{filteredPackages.length !== 1 ? "s" : ""}
            </span>
            <button
              onClick={clearFilters}
              className="text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] active:bg-[#E0E7FF] px-2 py-1 rounded-[var(--button-radius)] transition-colors"
            >
              Clear
            </button>
          </div>
        )}

        {/* Cards Grid / Scroll Container */}
        {isLoading ? (
          // Skeleton Loading State
          <>
            {/* Desktop Skeleton */}
            <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <PackageSkeleton key={i} />
              ))}
            </div>
            {/* Mobile Skeleton */}
            <div className="sm:hidden -mx-4 px-4">
              <div className="flex gap-4 overflow-hidden">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="flex-shrink-0 w-[85vw] max-w-[320px]">
                    <PackageSkeleton />
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : filteredPackages.length === 0 ? (
          // Empty State
          <div className="text-center py-12 sm:py-16">
            <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full bg-[#F8FAFC] flex items-center justify-center">
              <svg
                className="w-7 h-7 sm:w-8 sm:h-8 text-[#64748B]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-[#0F172A] mb-2">
              No packages found
            </h3>
            <p className="text-sm sm:text-base text-[#64748B] mb-4 px-4">
              Try adjusting your filters to see more options
            </p>
            <button
              onClick={clearFilters}
              className="px-5 py-2.5 bg-button-gradient text-white text-sm font-medium rounded-[var(--button-radius)] transition-all shadow-sm hover:shadow-md disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Grid */}
            <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {desktopPackages.map((pkg, i) => (
                <div
                  key={pkg.id}
                  className={`transition-all duration-200 ${i >= DESKTOP_LIMIT_BELOW_XL ? "hidden xl:block" : ""}`}
                >
                  <TravelPackageCard package={pkg} />
                </div>
              ))}
            </div>

            {/* Mobile Horizontal Scroll */}
            <div className="sm:hidden -mx-4">
              <div
                ref={scrollContainerRef}
                className="flex gap-4 overflow-x-auto pb-4 px-4 snap-x snap-mandatory scrollbar-hide"
                style={{
                  scrollbarWidth: "none",
                  msOverflowStyle: "none",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {mobilePackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex-shrink-0 w-[85vw] max-w-[320px] snap-center transition-all duration-200"
                  >
                    <TravelPackageCard package={pkg} />
                  </div>
                ))}
                {hasMoreOnMobile && (
                  <Link
                    href={viewAllHref}
                    className="flex-shrink-0 w-[60vw] max-w-[220px] snap-center flex flex-col items-center justify-center gap-3 rounded-[var(--radius-md)] border-2 border-dashed border-[#2563EB]/40 bg-[#EFF6FF] text-[#2563EB] font-medium text-center px-4"
                  >
                    <span className="text-3xl font-semibold">+{filteredPackages.length - MOBILE_LIMIT}</span>
                    <span>more package{filteredPackages.length - MOBILE_LIMIT !== 1 ? "s" : ""}</span>
                    <span className="inline-flex items-center gap-1 text-sm">
                      See all
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </span>
                  </Link>
                )}
              </div>

              {/* Scroll indicator dots - Interactive */}
              {mobilePackages.length > 1 && (
                <div
                  className="flex justify-center items-center mt-4 px-4"
                  role="tablist"
                  aria-label="Package cards"
                >
                  {mobilePackages.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const container = scrollContainerRef.current;
                        if (container) {
                          const cardWidth = container.offsetWidth * 0.85 + 16;
                          container.scrollTo({
                            left: cardWidth * i,
                            behavior: "smooth",
                          });
                        }
                      }}
                      className="group/dot flex items-center justify-center min-w-6 h-6 px-[3px]"
                      role="tab"
                      aria-selected={activeScrollIndex === i}
                      aria-label={`Go to package ${i + 1}`}
                    >
                      {/* Visual dot stays small; the button around it is a 24px tap target */}
                      <span
                        aria-hidden="true"
                        className={`block h-2 rounded-full transition-all duration-200 ${
                          activeScrollIndex === i
                            ? "bg-[#2563EB] w-6"
                            : "bg-[#E2E8F0] w-2 group-hover/dot:bg-[#2563EB]/50"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* View All Link */}
        {filteredPackages.length > 0 && (
          <div className="text-center mt-8 sm:mt-10">
            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 text-[#2563EB] hover:text-[#1D4ED8] font-medium border-2 border-[#2563EB]/50 hover:border-[#2563EB] hover:bg-[#EFF6FF] rounded-[var(--button-radius)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
            >
              {viewAllLabel}
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                />
              </svg>
            </Link>
          </div>
        )}
          </>
        )}
      </div>
    </section>
  );
};

export default PopularPackagesSection;
