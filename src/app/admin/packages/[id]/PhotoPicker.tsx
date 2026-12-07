"use client";
/* eslint-disable @next/next/no-img-element -- admin thumbnails load straight from Supabase */

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpTrayIcon, ExclamationCircleIcon, FolderIcon, MagnifyingGlassIcon, PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { CheckIcon, FolderOpenIcon } from "@heroicons/react/20/solid";
import { MAX_PHOTO_BYTES, PHOTO_TYPES, formatBytes, storageStatus } from "@/lib/admin/format";
import type { LibraryPhoto, StorageUsage } from "@/lib/admin/types";
import { StorageMeter, ui } from "../../ui";

type Props = {
  /** Place folder to open first, e.g. the day's overnight town. */
  initialPlace?: string;
  onPick: (url: string) => void;
  onClose: () => void;
};

async function getJson<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? "Something went wrong.");
  return body as T;
}

/** Choose a photo from package-images/Packages/Places/<place>, or upload a new one there. */
export default function PhotoPicker({ initialPlace, onPick, onClose }: Props) {
  const [places, setPlaces] = useState<string[]>([]);
  const [place, setPlace] = useState("");
  const [photos, setPhotos] = useState<LibraryPhoto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [newPlace, setNewPlace] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");
  const [dragging, setDragging] = useState(false);
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const space = usage ? storageStatus(usage) : null;
  const full = space?.level === "full";

  const target = newPlace.trim() || place;
  const shownPlaces = useMemo(() => {
    const s = placeQuery.trim().toLowerCase();
    return s ? places.filter((p) => p.toLowerCase().includes(s)) : places;
  }, [places, placeQuery]);

  useEffect(() => {
    fetch("/api/admin/photos")
      .then((r) => getJson<{ places: string[] }>(r))
      .then(({ places }) => {
        setPlaces(places);
        setPlace(places.find((p) => p.toLowerCase() === initialPlace?.toLowerCase()) ?? places[0] ?? "");
      })
      .catch((e: Error) => setError(e.message));
  }, [initialPlace]);

  useEffect(() => {
    fetch("/api/admin/storage")
      .then((r) => getJson<StorageUsage>(r))
      .then(setUsage)
      .catch(() => setUsage(null)); // the meter is optional; the server still checks space on upload
  }, []);

  useEffect(() => {
    if (!place) return;
    let live = true;
    setPhotos(null);
    fetch(`/api/admin/photos?place=${encodeURIComponent(place)}`)
      .then((r) => getJson<{ photos: LibraryPhoto[] }>(r))
      .then(({ photos }) => live && setPhotos(photos))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [place]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    // Keep the page behind the dialog from scrolling.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  /** Checks the photo in the browser first, so a bad file fails fast without uploading it. */
  function problemWith(file: File): string | null {
    if (!PHOTO_TYPES[file.type]) return "Use a .webp, .jpg or .png photo.";
    if (file.size > MAX_PHOTO_BYTES) return `The photo is ${formatBytes(file.size)}, over the ${formatBytes(MAX_PHOTO_BYTES)} limit. Make it smaller first (aim for under 500 KB).`;
    if (space && file.size > space.left)
      return space.left === 0
        ? "Photo storage is full. Delete photos you no longer use in Supabase, or upgrade the Supabase plan."
        : `Not enough storage space: this photo is ${formatBytes(file.size)} but only ${formatBytes(space.left)} is left.`;
    return null;
  }

  async function upload(file: File) {
    if (!target) return;
    const problem = problemWith(file);
    if (problem) {
      setError(problem);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.set("place", target);
      form.set("file", file);
      const { photo, usage: after } = await getJson<{ photo: LibraryPhoto; usage: StorageUsage | null }>(
        await fetch("/api/admin/photos", { method: "POST", body: form }),
      );
      if (after) setUsage(after);
      onPick(photo.url);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const choosePlace = (p: string) => {
    setPlace(p);
    setNewPlace("");
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-picker-title"
        className="flex h-[min(90vh,760px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-blue-50 text-blue-600">
            <PhotoIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="photo-picker-title" className="font-semibold text-slate-900">
              Choose a photo
            </h2>
            <p className="text-xs text-slate-500">Pick one from the photo library, or upload a new one.</p>
          </div>
          <button onClick={onClose} className={`${ui.iconBtn} ml-auto h-9 w-9`} aria-label="Close">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Places sidebar (wider screens) */}
          <aside className="hidden w-56 flex-none flex-col border-r border-slate-200 bg-slate-50/60 sm:flex">
            <div className="p-3">
              <div className="relative">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="Find a place…"
                  aria-label="Find a place"
                  className={`${ui.inputBare} border-slate-200 py-1.5 pl-8 pr-2 text-sm focus:border-blue-500 focus:ring-blue-500/10`}
                />
              </div>
            </div>
            <p className="px-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Places</p>
            <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 text-sm">
              {shownPlaces.map((p) => {
                const on = p === place && !newPlace.trim();
                return (
                  <li key={p}>
                    <button
                      onClick={() => choosePlace(p)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${
                        on ? "bg-white font-medium text-blue-700 shadow-xs ring-1 ring-slate-200" : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                      }`}
                    >
                      {on ? <FolderOpenIcon className="h-4 w-4 flex-none text-blue-500" /> : <FolderIcon className="h-4 w-4 flex-none text-slate-400" />}
                      <span className="truncate">{p}</span>
                    </button>
                  </li>
                );
              })}
              {places.length > 0 && shownPlaces.length === 0 && <li className="px-2.5 py-1.5 text-xs text-slate-400">No place matches.</li>}
            </ul>
          </aside>

          <div className="min-w-0 flex-1 overflow-y-auto p-5">
            {/* Places dropdown (small screens) */}
            <label className="mb-4 block sm:hidden">
              <span className="text-sm font-medium text-slate-700">Place</span>
              <select value={place} onChange={(e) => choosePlace(e.target.value)} className={`${ui.input} mt-1.5`}>
                {places.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>

            {/* Upload */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file && !uploading && !full) upload(file);
              }}
              className={`rounded-xl border-2 border-dashed p-4 transition ${dragging ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-slate-50/60"}`}
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white text-blue-600 shadow-xs ring-1 ring-slate-200">
                  <ArrowUpTrayIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-800">{dragging ? "Drop to upload" : "Upload a new photo"}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Drag a file here or click Upload. .webp or .jpg, landscape, ideally under 500 KB. It gets a new file name automatically, so the website never
                    shows an old copy.
                  </p>
                </div>
                {usage && (
                  <div className="w-full md:w-56">
                    <StorageMeter usage={usage} compact />
                  </div>
                )}
              </div>
              {space && space.level !== "ok" && (
                <p className={`mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-xs ring-1 ${space.level === "warn" ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-red-50 text-red-700 ring-red-200"}`}>
                  <ExclamationCircleIcon className="h-4 w-4 flex-none" />
                  {full
                    ? "Storage is full, so uploads are switched off. Delete photos you no longer use in Supabase, or upgrade the plan. You can still pick a photo below."
                    : `Storage is ${space.percent}% full. Keep new photos small (under 500 KB), and clear out unused photos in Supabase soon.`}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-500">Save in</span>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-1 font-medium text-slate-800 ring-1 ring-slate-200">
                  <FolderIcon className="h-4 w-4 text-slate-400" />
                  {target || "…"}
                </span>
                <input
                  value={newPlace}
                  onChange={(e) => setNewPlace(e.target.value)}
                  placeholder="or type a new place name"
                  aria-label="New place name"
                  className={`${ui.inputBare} w-52 border-slate-200 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:ring-blue-500/10`}
                />
                <button onClick={() => fileRef.current?.click()} disabled={uploading || !target || full} title={full ? "Storage is full" : undefined} className={`${ui.btnPrimary} sm:ml-auto`}>
                  {uploading ? (
                    <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  ) : (
                    <ArrowUpTrayIcon className="h-4 w-4" />
                  )}
                  {uploading ? "Uploading…" : "Upload photo"}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100">
                <ExclamationCircleIcon className="h-4 w-4 flex-none" />
                {error}
              </p>
            )}

            {/* Library */}
            <div className="mt-6 flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">Photos in {place || "…"}</h3>
              {photos && <span className="text-xs text-slate-400">{photos.length} photos</span>}
            </div>
            {photos === null ? (
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Loading photos">
                {Array.from({ length: 8 }, (_, i) => (
                  <li key={i} className="aspect-[3/2] animate-pulse rounded-xl bg-slate-100" />
                ))}
              </ul>
            ) : photos.length === 0 ? (
              <div className="mt-3 flex flex-col items-center rounded-xl border border-dashed border-slate-200 px-6 py-12 text-center">
                <PhotoIcon className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">No photos here yet. Upload the first one above.</p>
              </div>
            ) : (
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((ph) => (
                  <li key={ph.url}>
                    <button
                      onClick={() => {
                        onPick(ph.url);
                        onClose();
                      }}
                      className="group w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-left outline-none transition hover:border-blue-500 hover:shadow-md focus-visible:ring-4 focus-visible:ring-blue-500/25"
                    >
                      <span className="relative block">
                        <img src={ph.url} alt="" loading="lazy" className="aspect-[3/2] w-full bg-slate-100 object-cover" />
                        <span className="absolute inset-0 flex items-center justify-center bg-blue-600/0 opacity-0 transition group-hover:bg-blue-600/20 group-hover:opacity-100">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 shadow">
                            <CheckIcon className="h-3.5 w-3.5" /> Use this photo
                          </span>
                        </span>
                      </span>
                      <span className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                        <span className="truncate text-xs text-slate-600">{ph.name}</span>
                        <span className="flex-none text-[11px] text-slate-400">{Math.round(ph.size / 1024)} KB</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
