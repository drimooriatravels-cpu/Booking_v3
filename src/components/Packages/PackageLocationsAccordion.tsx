"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Dialog from "@mui/material/Dialog";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  HomeModernIcon,
  MapPinIcon,
  PaperAirplaneIcon,
  SparklesIcon,
  TruckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import type {
  Destination,
  DestinationDetail,
  DestinationWithDay,
  ImageCredit,
  RouteDayFromDb,
  RouteDayImage,
} from "@/types/packages";
import PhotoCredit from "@/components/common/PhotoCredit";

const PLACEHOLDER_IMAGE_BASE = "https://picsum.photos/seed";
const PLACEHOLDER_DESCRIPTION =
  "A day on your route. Explore at your own pace or follow your guide's suggestions.";
/** Thumbnails shown under the main photo before the rest collapse into "+N". */
const MAX_THUMBS = 4;

export type PackageLocationsAccordionProps = {
  destinations: Destination[];
  /** When provided (from DB), use these for image and description per stop. */
  locationDetails?: DestinationDetail[] | null;
  /** Total days in the package (from duration). Exactly this many rows are shown (one per day). */
  dayCount: number;
  /** When provided (from DB destination_days), each stop is shown with this day number. Otherwise day = index + 1. */
  destinationDays?: DestinationWithDay[] | null;
  /** When provided (from DB route_days), Locations & route uses only this—all data from DB. */
  routeDays?: RouteDayFromDb[] | null;
  /** Optional: package id for stable placeholder image seeds. */
  packageId?: string;
};

type RouteDay = {
  day: number;
  dayTo?: number;
  name: string;
  imageUrl: string;
  description: string;
  overnight?: string | null;
  accommodation?: string | null;
  mealPlan?: string | null;
  travelTime?: string | null;
  transportMode?: string | null;
  credit?: ImageCredit;
  activities?: string[];
  highlights?: string[];
  gallery?: RouteDayImage[];
};

function buildRouteDaysFromDb(
  dayCount: number,
  destinations: Destination[],
  dbDestinationDetails: DestinationDetail[] | null | undefined,
  destinationDays: DestinationWithDay[] | null | undefined,
  packageId?: string
): RouteDay[] {
  const days: RouteDay[] = [];
  const used = new Set<number>();

  for (let d = 1; d <= dayCount; d++) {
    let name: string;
    let imageUrl: string;
    let description: string;

    if (Array.isArray(destinationDays) && destinationDays.length > 0) {
      const idx = destinationDays.findIndex((x) => x.day === d);
      if (idx >= 0 && idx < destinations.length && !used.has(idx)) {
        used.add(idx);
        name = destinations[idx];
        const detail = Array.isArray(dbDestinationDetails) ? dbDestinationDetails[idx] : undefined;
        imageUrl = detail?.imageUrl ?? `${PLACEHOLDER_IMAGE_BASE}/day-${packageId ?? "pkg"}-${d}/1200/800`;
        description = detail?.description ?? PLACEHOLDER_DESCRIPTION;
      } else {
        name = `Day ${d} – Free exploration`;
        imageUrl = `${PLACEHOLDER_IMAGE_BASE}/day-${packageId ?? "pkg"}-${d}/1200/800`;
        description = PLACEHOLDER_DESCRIPTION;
      }
    } else {
      const idx = d - 1;
      if (idx < destinations.length) {
        name = destinations[idx];
        const detail = Array.isArray(dbDestinationDetails) ? dbDestinationDetails[idx] : undefined;
        imageUrl = detail?.imageUrl ?? `${PLACEHOLDER_IMAGE_BASE}/day-${packageId ?? "pkg"}-${d}/1200/800`;
        description = detail?.description ?? PLACEHOLDER_DESCRIPTION;
      } else {
        name = `Day ${d} – Free exploration`;
        imageUrl = `${PLACEHOLDER_IMAGE_BASE}/day-${packageId ?? "pkg"}-${d}/1200/800`;
        description = PLACEHOLDER_DESCRIPTION;
      }
    }

    days.push({ day: d, name, imageUrl, description });
  }

  return days;
}

/** Split a day's description into one activity per sentence. */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Fork & knife; heroicons has no meal icon. */
function MealIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7 3v8m-3-8v5a3 3 0 0 0 6 0V3M7 11v10" />
      <path d="M17 21V3c-2.2 1.2-3.5 3.6-3.5 7v3.5H17" />
    </svg>
  );
}

type Fact = { key: string; label: string; value: string; Icon: React.ComponentType<{ className?: string }> };

function dayFacts(r: RouteDay): Fact[] {
  const facts: (Fact | null)[] = [
    r.accommodation?.trim() ? { key: "stay", label: "Accommodation", value: r.accommodation, Icon: HomeModernIcon } : null,
    r.mealPlan?.trim() ? { key: "meals", label: "Meal Plan", value: r.mealPlan, Icon: MealIcon } : null,
    r.transportMode?.trim() ? { key: "transport", label: "Transport Mode", value: r.transportMode, Icon: TruckIcon } : null,
    r.travelTime?.trim() ? { key: "time", label: "Travel Time", value: r.travelTime, Icon: ClockIcon } : null,
  ];
  return facts.filter((f): f is Fact => f !== null);
}

const DEPARTURE_AIRPORT = "Bandaranaike International Airport";
const DEPARTURE_AIRPORT_CODE = "CMB";

/**
 * Shown on the airport departure day in place of photos: the transfer from the last overnight stop
 * to the airport, with the drive time and vehicle on the line between them.
 */
function DepartureTransfer({ from, travelTime, transport }: { from?: string; travelTime?: string | null; transport?: string | null }) {
  const time = travelTime?.trim().replace(/^approx\.?\s*/i, "");
  return (
    <div
      role="group"
      aria-label="Airport transfer"
      className="rounded-[var(--radius-md)] border border-slate-200 bg-gradient-to-br from-sky-50 to-white p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 text-[var(--color-primary)]">
            <MapPinIcon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Pick-up</div>
            <div className="text-sm font-semibold text-slate-900">{from ? `Your hotel in ${from}` : "Your hotel"}</div>
          </div>
        </div>

        {/* Connector: vertical on mobile, horizontal from sm up */}
        <div className="flex sm:flex-col items-center gap-2 pl-5 sm:pl-0 sm:w-36" aria-hidden={!time}>
          <span className="block w-px h-6 sm:w-full sm:h-px border-l sm:border-l-0 sm:border-t border-dashed border-slate-300" />
          {time && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 whitespace-nowrap">
              <ClockIcon className="w-3.5 h-3.5" />
              {time}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 min-w-0 sm:justify-end">
          <span className="w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center flex-shrink-0 text-white sm:order-2">
            <PaperAirplaneIcon className="w-5 h-5 -rotate-45" />
          </span>
          <div className="min-w-0 sm:text-right">
            <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Drop-off · {DEPARTURE_AIRPORT_CODE}</div>
            <div className="text-sm font-semibold text-slate-900">{DEPARTURE_AIRPORT}</div>
          </div>
        </div>
      </div>

      {transport?.trim() && (
        <p className="mt-4 pt-3 border-t border-slate-200 flex items-start gap-2 text-xs text-slate-600">
          <TruckIcon className="w-4 h-4 flex-shrink-0 text-slate-400" />
          <span>
            {transport}. Your chauffeur-guide confirms the pick-up time from your flight details.
          </span>
        </p>
      )}
    </div>
  );
}

type Lightbox = { images: RouteDayImage[]; index: number; title: string };

function DayLightbox({ lightbox, onClose, onMove }: { lightbox: Lightbox | null; onClose: () => void; onMove: (delta: number) => void }) {
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") onMove(-1);
      if (e.key === "ArrowRight") onMove(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, onMove]);

  const image = lightbox?.images[lightbox.index];
  const many = (lightbox?.images.length ?? 0) > 1;
  const navClass =
    "absolute top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white";

  return (
    <Dialog
      open={!!lightbox}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      aria-label={lightbox ? `${lightbox.title} photos` : undefined}
      slotProps={{ paper: { sx: { bgcolor: "#0F172A", borderRadius: "var(--radius-md)", m: 2, width: "calc(100% - 32px)" } } }}
    >
      {lightbox && image && (
        <div className="relative">
          <div className="relative w-full h-[60vh] max-h-[640px] bg-black">
            <Image src={image.url} alt={image.caption ?? lightbox.title} fill className="object-contain" sizes="(max-width: 1200px) 100vw, 1200px" />
            <PhotoCredit credit={image.credit} linked />
          </div>
          <button type="button" onClick={onClose} aria-label="Close photos" className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <XMarkIcon className="w-5 h-5" />
          </button>
          {many && (
            <>
              <button type="button" onClick={() => onMove(-1)} aria-label="Previous photo" className={`${navClass} left-3`}>
                <ChevronLeftIcon className="w-5 h-5" />
              </button>
              <button type="button" onClick={() => onMove(1)} aria-label="Next photo" className={`${navClass} right-3`}>
                <ChevronRightIcon className="w-5 h-5" />
              </button>
            </>
          )}
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-white/90">
            <span className="truncate">{image.caption ?? lightbox.title}</span>
            {many && (
              <span className="text-white/60 flex-shrink-0">
                {lightbox.index + 1} / {lightbox.images.length}
              </span>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

export default function PackageLocationsAccordion({
  destinations,
  locationDetails: dbDestinationDetails,
  dayCount,
  destinationDays,
  routeDays: routeDaysFromDb,
  packageId,
}: PackageLocationsAccordionProps) {
  const routeDays = useMemo((): RouteDay[] => {
    if (Array.isArray(routeDaysFromDb) && routeDaysFromDb.length > 0) {
      return routeDaysFromDb.map((r) => ({
        day: r.day,
        dayTo: r.dayTo,
        name: r.name,
        imageUrl: r.imageUrl,
        description: r.description,
        overnight: r.overnight ?? undefined,
        accommodation: r.accommodation ?? undefined,
        mealPlan: r.mealPlan ?? undefined,
        travelTime: r.travelTime ?? undefined,
        transportMode: r.transportMode ?? undefined,
        credit: r.credit,
        activities: r.activities,
        highlights: r.highlights,
        gallery: r.gallery,
      }));
    }
    return buildRouteDaysFromDb(
      Math.max(1, dayCount),
      destinations,
      dbDestinationDetails,
      destinationDays,
      packageId
    );
  }, [routeDaysFromDb, dayCount, destinations, dbDestinationDetails, destinationDays, packageId]);

  const [lightbox, setLightbox] = useState<Lightbox | null>(null);
  const closeLightbox = useCallback(() => setLightbox(null), []);
  const moveLightbox = useCallback(
    (delta: number) =>
      setLightbox((lb) => (lb ? { ...lb, index: (lb.index + delta + lb.images.length) % lb.images.length } : lb)),
    []
  );

  return (
    <div className="space-y-3">
      {routeDays.map((routeDay, index) => {
        const { day, dayTo, name, imageUrl, description, credit } = routeDay;
        const dayLabel = dayTo ? `Days ${day}–${dayTo}` : `Day ${day}`;
        const pad = (n: number) => String(n).padStart(2, "0");
        // "Day 01 — Arrival in Kandy" (the title may already start with "Day N").
        const heading = /^days?s+d/i.test(name)
          ? name
          : `${dayTo ? `Days ${pad(day)}–${pad(dayTo)}` : `Day ${pad(day)}`} — ${name}`;
        // "Day 1 · Kandy"; the last day has no overnight stop.
        const isDeparture = !routeDay.overnight?.trim() && (day === dayCount || dayTo === dayCount);
        const place = routeDay.overnight?.trim() || (isDeparture ? "Departure" : "");
        // The departure card already shows the drive time and vehicle.
        const facts = dayFacts(routeDay).filter((f) => !isDeparture || (f.key !== "time" && f.key !== "transport"));
        const departureFrom = isDeparture ? routeDays[index - 1]?.overnight?.trim() || undefined : undefined;
        const images: RouteDayImage[] = [
          { url: imageUrl, caption: name, credit },
          ...(routeDay.gallery ?? []).filter((g) => g.url !== imageUrl),
        ];
        const thumbs = images.slice(1, 1 + MAX_THUMBS);
        const hiddenCount = images.length - 1 - thumbs.length;
        // Explicit activities sit under the description; otherwise the description itself becomes the list.
        const explicitActivities = routeDay.activities?.length ? routeDay.activities : null;
        const activities = explicitActivities ?? sentences(description);
        const highlights = routeDay.highlights ?? [];
        const openPhoto = (index: number) => setLightbox({ images, index, title: `${dayLabel}: ${name}` });

        return (
          <Accordion
            key={day}
            disableGutters
            elevation={0}
            slotProps={{ transition: { unmountOnExit: true } }}
            sx={{
              borderRadius: "var(--radius)",
              border: "1px solid #E2E8F0",
              overflow: "hidden",
              "&:before": { display: "none" },
              "&.Mui-expanded": { borderColor: "#CBD5E1", boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)" },
            }}
          >
            <AccordionSummary
              sx={{
                px: 2,
                py: 1,
                "& .MuiAccordionSummary-content": { my: 1, minWidth: 0 },
                "&.Mui-expanded .day-toggle-v": { transform: "scaleY(0)" },
              }}
            >
              <div className="flex items-start gap-3 w-full min-w-0">
                {/* Plus that turns into a minus when the day is open */}
                <svg viewBox="0 0 16 16" aria-hidden="true" className="w-3.5 h-3.5 mt-[3px] flex-shrink-0 text-[var(--color-primary)]">
                  <path d="M2 8h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <path className="day-toggle-v origin-center transition-transform duration-200" d="M8 2v12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>

                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-semibold text-slate-900 leading-5">{heading}</h3>
                  <div className="flex items-center gap-1 text-xs text-slate-500 leading-4 mt-1 min-w-0">
                    <span className="truncate">
                      {dayLabel}
                      {place ? ` · ${place}` : ""}
                    </span>
                    {isDeparture && <PaperAirplaneIcon className="w-3.5 h-3.5 flex-shrink-0 -rotate-45 text-[var(--color-primary)]" aria-hidden="true" />}
                  </div>
                </div>
              </div>
            </AccordionSummary>

            <AccordionDetails sx={{ px: 2, pb: 2.5, pt: 0 }}>
              <div className="space-y-5">
                {/* Airport departure day: the transfer instead of photos */}
                {isDeparture && (
                  <DepartureTransfer from={departureFrom} travelTime={routeDay.travelTime} transport={routeDay.transportMode} />
                )}

                {/* Photos */}
                {!isDeparture && (
                <div className="space-y-2">
                  <div className="group relative w-full h-52 sm:h-64 rounded-[var(--radius-md)] overflow-hidden border border-slate-200 bg-slate-100">
                    <Image
                      src={imageUrl}
                      alt={`${name} – ${dayLabel}`}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      sizes="(max-width: 1024px) 100vw, 55vw"
                      loading="lazy"
                    />
                    {/* Click target sits over the photo; the credit stays above it so its links work. */}
                    <button
                      type="button"
                      onClick={() => openPhoto(0)}
                      aria-label={`View photos of ${name}`}
                      className="absolute inset-0 cursor-zoom-in rounded-[var(--radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-primary)]"
                    />
                    {images.length > 1 && (
                      <span className="pointer-events-none absolute top-2 left-2 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white">
                        {images.length} photos
                      </span>
                    )}
                    <PhotoCredit credit={credit} linked />
                  </div>
                  {thumbs.length > 0 && (
                    <div className="grid grid-cols-4 gap-2">
                      {thumbs.map((img, i) => {
                        const isLast = i === thumbs.length - 1 && hiddenCount > 0;
                        return (
                          <button
                            key={img.url}
                            type="button"
                            onClick={() => openPhoto(i + 1)}
                            aria-label={isLast ? `View ${hiddenCount} more photos` : `View photo of ${img.caption ?? name}`}
                            className="group relative h-16 sm:h-20 rounded-[var(--radius-sm)] overflow-hidden border border-slate-200 bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                          >
                            <Image
                              src={img.url}
                              alt={img.caption ?? name}
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                              sizes="(max-width: 640px) 25vw, 140px"
                              loading="lazy"
                            />
                            {isLast ? (
                              <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
                                +{hiddenCount}
                              </span>
                            ) : (
                              img.caption && (
                                <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-3 text-left text-[10px] font-medium text-white">
                                  {img.caption}
                                </span>
                              )
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                )}

                {/* Key facts */}
                {facts.length > 0 && (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {facts.map(({ key, label, value, Icon }) => (
                      <div key={key} className="flex items-start gap-3 rounded-[var(--radius)] border border-slate-200 bg-slate-50 px-3 py-2.5">
                        <span className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 text-[var(--color-primary)]">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</dt>
                          <dd className="text-sm font-medium text-slate-800 break-words">{value}</dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                )}

                {/* Activities */}
                <div>
                  {explicitActivities && (
                    <p className="text-sm text-slate-600 leading-relaxed mb-3">{description}</p>
                  )}
                  <h4 className="text-sm font-semibold text-slate-900 mb-2">Activities</h4>
                  <ul className="space-y-2">
                    {activities.map((a, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700 leading-relaxed">
                        <CheckCircleIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Highlights */}
                {highlights.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-2">Highlights</h4>
                    <div className="flex flex-wrap gap-2">
                      {highlights.map((h) => (
                        <span
                          key={h}
                          className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                        >
                          <SparklesIcon className="w-3.5 h-3.5" />
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </AccordionDetails>
          </Accordion>
        );
      })}

      <DayLightbox lightbox={lightbox} onClose={closeLightbox} onMove={moveLightbox} />
    </div>
  );
}
