"use client";
/* eslint-disable @next/next/no-img-element -- admin thumbnails load straight from Supabase */

import { useEffect, useRef, useState } from "react";
import type { LibraryPhoto } from "@/lib/admin/types";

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
  const fileRef = useRef<HTMLInputElement>(null);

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
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function upload(file: File) {
    const target = newPlace.trim() || place;
    setError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.set("place", target);
      form.set("file", file);
      const { photo } = await getJson<{ photo: LibraryPhoto }>(await fetch("/api/admin/photos", { method: "POST", body: form }));
      onPick(photo.url);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose a photo"
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Choose a photo</h2>
          <button onClick={onClose} className="ml-auto rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <ul className="w-44 flex-none overflow-y-auto border-r border-slate-200 py-2 text-sm">
            {places.map((p) => (
              <li key={p}>
                <button
                  onClick={() => {
                    setPlace(p);
                    setNewPlace("");
                  }}
                  className={`w-full px-4 py-1.5 text-left ${p === place ? "bg-blue-50 font-medium text-[#2563EB]" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  {p}
                </button>
              </li>
            ))}
          </ul>

          <div className="min-w-0 flex-1 overflow-y-auto p-4">
            <div className="mb-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-sm">
              <p className="font-medium text-slate-800">Upload a new photo</p>
              <p className="mt-0.5 text-xs text-slate-500">
                .webp or .jpg, landscape, ideally under 500 KB. It gets a new file name automatically, so the website never shows an old copy.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-slate-600">Save in</span>
                <span className="rounded bg-white px-2 py-1 font-medium text-slate-800 ring-1 ring-slate-200">{newPlace.trim() || place || "…"}</span>
                <input
                  value={newPlace}
                  onChange={(e) => setNewPlace(e.target.value)}
                  placeholder="or type a new place name"
                  className="w-48 rounded-lg border border-slate-300 px-2 py-1"
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading || !(newPlace.trim() || place)}
                  className="rounded-lg bg-[#2563EB] px-3 py-1.5 font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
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

            {error && <p className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}

            <p className="mb-2 text-sm font-medium text-slate-800">Photos in {place || "…"}</p>
            {photos === null ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : photos.length === 0 ? (
              <p className="text-sm text-slate-500">No photos here yet.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((ph) => (
                  <li key={ph.url}>
                    <button
                      onClick={() => {
                        onPick(ph.url);
                        onClose();
                      }}
                      className="group w-full overflow-hidden rounded-lg border border-slate-200 text-left hover:border-[#2563EB] hover:ring-2 hover:ring-[#2563EB]/30"
                    >
                      <img src={ph.url} alt="" loading="lazy" className="aspect-[3/2] w-full bg-slate-100 object-cover" />
                      <span className="block truncate px-2 py-1 text-xs text-slate-600">{ph.name}</span>
                      <span className="block px-2 pb-1 text-[11px] text-slate-400">{Math.round(ph.size / 1024)} KB</span>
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
