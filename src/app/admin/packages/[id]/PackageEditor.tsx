"use client";
/* eslint-disable @next/next/no-img-element -- admin thumbnails load straight from Supabase */

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowTopRightOnSquareIcon,
  ArrowUturnLeftIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  DocumentTextIcon,
  MapPinIcon,
  MoonIcon,
  PhotoIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon, ExclamationCircleIcon, StarIcon as StarSolid } from "@heroicons/react/20/solid";
import type { AdminDay, AdminPackage } from "@/lib/admin/types";
import { savePackageAction } from "../../actions";
import { ui } from "../../ui";
import PhotoPicker from "./PhotoPicker";

type PickerTarget = { place?: string; onPick: (url: string) => void };
type IconType = typeof PhotoIcon;

const SECTIONS = [
  { id: "details", label: "Details", icon: DocumentTextIcon },
  { id: "photos", label: "Photos", icon: PhotoIcon },
  { id: "itinerary", label: "Itinerary", icon: CalendarDaysIcon },
] as const;

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function Field({ label, hint, aside, children }: { label: string; hint?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm font-medium text-slate-700">
        {label}
        {aside && <span className="text-xs font-normal text-slate-400">{aside}</span>}
      </span>
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

/** A list of short texts edited as one item per line. */
function LinesField({ label, hint, value, onChange, rows = 4 }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void; rows?: number }) {
  const count = value.filter((v) => v.trim()).length;
  return (
    <Field label={label} hint={hint ?? "One item per line."} aside={`${count} ${count === 1 ? "item" : "items"}`}>
      <textarea className={`${ui.input} leading-relaxed`} rows={rows} value={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />
    </Field>
  );
}

function Section({ id, title, intro, icon: Icon, action, children }: { id: string; title: string; intro?: string; icon: IconType; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className={`${ui.card} scroll-mt-24`}>
      <header className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-blue-50 text-blue-600">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {intro && <p className="mt-0.5 text-sm text-slate-500">{intro}</p>}
        </div>
        {action}
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function SubHeading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h3 className="text-sm font-semibold text-slate-800">{children}</h3>
      {aside && <span className="text-xs text-slate-400">{aside}</span>}
    </div>
  );
}

/** Small square icon button used on photo tiles. */
function TileBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`${ui.iconBtn} h-7 w-7 ${danger ? "hover:bg-red-50 hover:text-red-600" : ""}`}
    >
      {children}
    </button>
  );
}

function AddPhotoTile({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group/add flex aspect-[3/2] w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 text-sm font-medium text-slate-500 outline-none transition hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600 focus-visible:ring-4 focus-visible:ring-blue-500/25"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 transition group-hover/add:bg-blue-100">
        <PlusIcon className="h-4 w-4" />
      </span>
      Add photo
    </button>
  );
}

const dayLabel = (d: AdminDay) => (d.day_to ? `${d.day}–${d.day_to}` : `${d.day}`);

export default function PackageEditor({ initial, packageTypes }: { initial: AdminPackage; packageTypes: string[] }) {
  const [pkg, setPkg] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState<string>(SECTIONS[0].id);
  const dirty = JSON.stringify(pkg) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Highlight the section in view in the side navigation.
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-80px 0px -55% 0px" },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const set = <K extends keyof AdminPackage>(key: K, value: AdminPackage[K]) => setPkg((p) => ({ ...p, [key]: value }));
  const setDay = (i: number, patch: Partial<AdminDay>) =>
    setPkg((p) => ({ ...p, route_days: p.route_days.map((d, j) => (j === i ? { ...d, ...patch } : d)) }));

  const mainPlace = pkg.destinations.filter((d) => d !== "Katunayake").at(0);

  async function save() {
    setMessage(null);
    setSaving(true);
    try {
      const res = await savePackageAction(pkg);
      if (res.ok) {
        setSaved(pkg);
        setMessage({ ok: true, text: "Saved. The website shows the change now." });
      } else {
        setMessage({ ok: false, text: res.error });
      }
    } catch {
      setMessage({ ok: false, text: "Saving failed. Check your internet connection, or sign in again." });
    } finally {
      setSaving(false);
    }
  }

  // Ctrl/Cmd + S saves.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  const canSave = dirty && !saving;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (canSave) saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSave]);

  const status = saving
    ? { tone: "text-slate-600", dot: "bg-blue-500 animate-pulse", text: "Saving…" }
    : message && !message.ok
      ? { tone: "text-red-700", dot: "bg-red-500", text: message.text, icon: ExclamationCircleIcon }
      : dirty
        ? { tone: "text-slate-700", dot: "bg-amber-500", text: "You have unsaved changes." }
        : message?.ok
          ? { tone: "text-green-700", dot: "bg-green-500", text: message.text, icon: CheckCircleIcon }
          : { tone: "text-slate-500", dot: "bg-slate-300", text: "No changes yet." };

  return (
    <div className="pb-32">
      {/* ---------- Page header ---------- */}
      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
        <img src={pkg.image_url} alt="" className="h-20 w-32 flex-none rounded-xl bg-slate-100 object-cover shadow-sm ring-1 ring-slate-200" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-900">{saved.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {saved.package_type && <span className={`${ui.badge} bg-blue-50 text-blue-700 ring-1 ring-blue-100`}>{saved.package_type}</span>}
            <span className={`${ui.badge} bg-slate-100 text-slate-600`}>
              <CalendarDaysIcon className="h-3.5 w-3.5" />
              {saved.duration}
            </span>
            <span className={`${ui.badge} bg-slate-100 text-slate-600`}>{saved.price > 0 ? `$${saved.price.toLocaleString()} / person` : "Request a Quote"}</span>
          </div>
        </div>
        <a href={`/packages/${encodeURIComponent(pkg.id)}`} target="_blank" className={ui.btnSecondary}>
          <ArrowTopRightOnSquareIcon className="h-4 w-4" />
          Open on website
        </a>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* ---------- Section nav ---------- */}
        <nav className="hidden lg:block" aria-label="Sections">
          <ul className="sticky top-24 space-y-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={() => setActive(s.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active === s.id ? "bg-white text-blue-700 shadow-xs ring-1 ring-slate-200" : "text-slate-500 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  <s.icon className="h-4 w-4" />
                  {s.label}
                  {s.id === "photos" && <span className="ml-auto text-xs text-slate-400">{pkg.gallery_urls.length}</span>}
                  {s.id === "itinerary" && <span className="ml-auto text-xs text-slate-400">{pkg.route_days.length}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* ---------- Details ---------- */}
          <Section id="details" title="Details" intro="The basics shown on the package card and at the top of the package page." icon={DocumentTextIcon}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Title" hint="Shown on the package card and the browser tab.">
                <input className={ui.input} value={pkg.title} onChange={(e) => set("title", e.target.value)} />
              </Field>
              <Field label="Category" hint="Pick an existing category so the website filters stay tidy.">
                <input className={ui.input} list="package-types" value={pkg.package_type} onChange={(e) => set("package_type", e.target.value)} />
                <datalist id="package-types">
                  {packageTypes.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </Field>
              <Field label="Duration" hint="Keep this style: 5 Days / 4 Nights">
                <input className={ui.input} value={pkg.duration} onChange={(e) => set("duration", e.target.value)} />
              </Field>
              <Field label="Price (USD per person)" hint="0 shows “Request a Quote”.">
                <span className="relative block">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
                  <input
                    className={`${ui.inputBare} border-slate-200 py-2 pl-7 text-sm pr-3 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10`}
                    type="number"
                    min={0}
                    step={1}
                    value={Number.isFinite(pkg.price) ? pkg.price : 0}
                    onChange={(e) => set("price", e.target.value === "" ? 0 : Number(e.target.value))}
                  />
                </span>
              </Field>
            </div>
            <div className="mt-5">
              <Field label="Description" hint="The overview paragraph at the top of the package page." aside={`${pkg.description.length} characters`}>
                <textarea className={`${ui.input} leading-relaxed`} rows={5} value={pkg.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <LinesField label="Highlights" value={pkg.highlights} onChange={(v) => set("highlights", v)} rows={6} />
              <LinesField label="Best for" hint="Who the tour suits, one per line." value={pkg.best_for} onChange={(v) => set("best_for", v)} rows={6} />
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <MapPinIcon className="h-4 w-4 text-slate-400" /> Route
              </p>
              <ol className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
                {pkg.destinations.map((d, i) => (
                  <li key={`${d}-${i}`} className="flex items-center gap-1.5">
                    {i > 0 && <ArrowRightIcon className="h-3 w-3 text-slate-300" />}
                    <span className="rounded-md bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">{d}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-xs text-slate-500">The route drives the map, so it can&apos;t be changed here. Ask the site owner.</p>
            </div>
          </Section>

          {/* ---------- Photos ---------- */}
          <Section
            id="photos"
            title="Photos"
            intro="The cover appears on the package card. The gallery is the photo grid at the top of the package page; the first photo is shown large."
            icon={PhotoIcon}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative">
                <img src={pkg.image_url} alt="" className="h-36 w-56 rounded-xl bg-slate-100 object-cover ring-1 ring-slate-200" />
                <span className={`${ui.badge} absolute left-2 top-2 bg-blue-600 text-white shadow-sm`}>
                  <StarSolid className="h-3 w-3" /> Cover
                </span>
              </div>
              <div>
                <SubHeading>Cover photo</SubHeading>
                <p className="mt-1 max-w-xs text-sm text-slate-500">Pick a new one from the library, or mark any gallery photo with the star.</p>
                <button className={`${ui.btnSecondary} mt-3`} onClick={() => setPicker({ place: mainPlace, onPick: (url) => set("image_url", url) })}>
                  <ArrowPathIcon className="h-4 w-4" />
                  Change cover
                </button>
              </div>
            </div>

            <div className="mt-8">
              <SubHeading aside={`${pkg.gallery_urls.length} photos`}>Gallery</SubHeading>
              <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {pkg.gallery_urls.map((url, i) => (
                  <li key={`${url}-${i}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-sm">
                    <div className="relative">
                      <img src={url} alt="" loading="lazy" className="aspect-[3/2] w-full bg-slate-100 object-cover" />
                      <span className={`${ui.badge} absolute left-2 top-2 bg-slate-900/70 text-white backdrop-blur`}>{i === 0 ? "1 · Large" : i + 1}</span>
                      {url === pkg.image_url && (
                        <span className={`${ui.badge} absolute right-2 top-2 bg-blue-600 text-white shadow-sm`}>
                          <StarSolid className="h-3 w-3" /> Cover
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 px-1.5 py-1.5">
                      <TileBtn label="Move left" disabled={i === 0} onClick={() => set("gallery_urls", move(pkg.gallery_urls, i, i - 1))}>
                        <ArrowLeftIcon className="h-4 w-4" />
                      </TileBtn>
                      <TileBtn label="Move right" disabled={i === pkg.gallery_urls.length - 1} onClick={() => set("gallery_urls", move(pkg.gallery_urls, i, i + 1))}>
                        <ArrowRightIcon className="h-4 w-4" />
                      </TileBtn>
                      <span className="mx-auto" />
                      <TileBtn
                        label="Replace photo"
                        onClick={() => setPicker({ place: mainPlace, onPick: (u) => set("gallery_urls", pkg.gallery_urls.map((x, j) => (j === i ? u : x))) })}
                      >
                        <ArrowPathIcon className="h-4 w-4" />
                      </TileBtn>
                      <TileBtn label={url === pkg.image_url ? "This is the cover" : "Use as cover"} disabled={url === pkg.image_url} onClick={() => set("image_url", url)}>
                        {url === pkg.image_url ? <StarSolid className="h-4 w-4 text-blue-600" /> : <StarIcon className="h-4 w-4" />}
                      </TileBtn>
                      <TileBtn label="Remove photo" danger disabled={pkg.gallery_urls.length <= 1} onClick={() => set("gallery_urls", pkg.gallery_urls.filter((_, j) => j !== i))}>
                        <TrashIcon className="h-4 w-4" />
                      </TileBtn>
                    </div>
                  </li>
                ))}
                <li>
                  <AddPhotoTile onClick={() => setPicker({ place: mainPlace, onPick: (u) => setPkg((p) => ({ ...p, gallery_urls: [...p.gallery_urls, u] })) })} />
                </li>
              </ul>
            </div>
          </Section>

          {/* ---------- Itinerary ---------- */}
          <Section id="itinerary" title="Day-by-day itinerary" intro="Open a day to change its text and photos." icon={CalendarDaysIcon}>
            <div className="space-y-3">
              {pkg.route_days.map((d, i) => (
                <details key={d.day} className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition open:border-blue-200 open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center gap-4 p-3 outline-none transition hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue-500/25 [&::-webkit-details-marker]:hidden">
                    <img src={d.image_url} alt="" loading="lazy" className="h-14 w-20 flex-none rounded-lg bg-slate-100 object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Day {dayLabel(d)}</p>
                      <p className="truncate font-medium text-slate-900">{d.name || <span className="italic text-slate-400">No title</span>}</p>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                        {d.overnight && (
                          <span className="inline-flex items-center gap-1">
                            <MoonIcon className="h-3.5 w-3.5" /> {d.overnight}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <PhotoIcon className="h-3.5 w-3.5" /> {d.gallery.length + 1} photos
                        </span>
                      </p>
                    </div>
                    <ChevronDownIcon className="h-5 w-5 flex-none text-slate-400 transition group-open:rotate-180" />
                  </summary>

                  <div className="border-t border-slate-100 bg-slate-50/50 p-4 sm:p-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Day title">
                        <input className={ui.input} value={d.name} onChange={(e) => setDay(i, { name: e.target.value })} />
                      </Field>
                      <Field label="Overnight in" hint="Town shown under the title. Empty on the departure day.">
                        <input className={ui.input} value={d.overnight} onChange={(e) => setDay(i, { overnight: e.target.value })} />
                      </Field>
                      <Field label="Accommodation">
                        <input className={ui.input} value={d.accommodation} onChange={(e) => setDay(i, { accommodation: e.target.value })} />
                      </Field>
                      <Field label="Meal plan">
                        <input className={ui.input} value={d.meal_plan} onChange={(e) => setDay(i, { meal_plan: e.target.value })} />
                      </Field>
                      <Field label="Transport">
                        <input className={ui.input} value={d.transport_mode} onChange={(e) => setDay(i, { transport_mode: e.target.value })} />
                      </Field>
                      <Field label="Travel time">
                        <input className={ui.input} value={d.travel_time} onChange={(e) => setDay(i, { travel_time: e.target.value })} />
                      </Field>
                    </div>
                    <div className="mt-5">
                      <Field label="Description">
                        <textarea className={`${ui.input} leading-relaxed`} rows={5} value={d.description} onChange={(e) => setDay(i, { description: e.target.value })} />
                      </Field>
                    </div>
                    <div className="mt-5 grid gap-5 sm:grid-cols-2">
                      <LinesField label="Activities" value={d.activities} onChange={(v) => setDay(i, { activities: v })} rows={5} />
                      <LinesField label="Highlights of the day" value={d.highlights} onChange={(v) => setDay(i, { highlights: v })} rows={5} />
                    </div>

                    <div className="mt-6 flex flex-col gap-4 border-t border-slate-200/70 pt-6 sm:flex-row sm:items-center">
                      <img src={d.image_url} alt="" loading="lazy" className="h-32 w-48 rounded-xl bg-slate-100 object-cover ring-1 ring-slate-200" />
                      <div>
                        <SubHeading>Main photo</SubHeading>
                        <p className="mt-1 text-sm text-slate-500">Shown next to this day on the package page.</p>
                        <button
                          className={`${ui.btnSecondary} mt-3`}
                          onClick={() => setPicker({ place: d.overnight || mainPlace, onPick: (u) => setDay(i, { image_url: u }) })}
                        >
                          <ArrowPathIcon className="h-4 w-4" />
                          Change main photo
                        </button>
                      </div>
                    </div>

                    <div className="mt-6">
                      <SubHeading aside={`${d.gallery.length} photos`}>Extra photos</SubHeading>
                      <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                        {d.gallery.map((g, j) => (
                          <li key={`${g.url}-${j}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <img src={g.url} alt="" loading="lazy" className="aspect-[3/2] w-full bg-slate-100 object-cover" />
                            <div className="p-1.5">
                              <input
                                className={`${ui.inputBare} border-slate-200 px-2 py-1 text-xs focus:border-blue-500 focus:ring-blue-500/10`}
                                placeholder="Caption, e.g. Sigiriya Rock"
                                aria-label="Caption"
                                value={g.caption}
                                onChange={(e) => setDay(i, { gallery: d.gallery.map((x, k) => (k === j ? { ...x, caption: e.target.value } : x)) })}
                              />
                              <div className="mt-1 flex items-center gap-0.5">
                                <TileBtn label="Move left" disabled={j === 0} onClick={() => setDay(i, { gallery: move(d.gallery, j, j - 1) })}>
                                  <ArrowLeftIcon className="h-4 w-4" />
                                </TileBtn>
                                <TileBtn label="Move right" disabled={j === d.gallery.length - 1} onClick={() => setDay(i, { gallery: move(d.gallery, j, j + 1) })}>
                                  <ArrowRightIcon className="h-4 w-4" />
                                </TileBtn>
                                <span className="mx-auto" />
                                <TileBtn label="Remove photo" danger onClick={() => setDay(i, { gallery: d.gallery.filter((_, k) => k !== j) })}>
                                  <TrashIcon className="h-4 w-4" />
                                </TileBtn>
                              </div>
                            </div>
                          </li>
                        ))}
                        <li>
                          <AddPhotoTile
                            onClick={() =>
                              setPicker({
                                place: d.overnight || mainPlace,
                                onPick: (u) =>
                                  setPkg((p) => ({
                                    ...p,
                                    route_days: p.route_days.map((x, k) => (k === i ? { ...x, gallery: [...x.gallery, { url: u, caption: x.overnight }] } : x)),
                                  })),
                              })
                            }
                          />
                        </li>
                      </ul>
                    </div>
                  </div>
                </details>
              ))}
              {pkg.route_days.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center text-sm text-slate-500">This package has no itinerary days.</div>
              )}
            </div>
          </Section>
        </div>
      </div>

      {/* ---------- Save bar ---------- */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[1500] px-4">
        <div
          className={`pointer-events-auto mx-auto flex max-w-3xl flex-wrap items-center gap-3 rounded-2xl border bg-white/95 px-4 py-3 shadow-xl shadow-slate-900/10 backdrop-blur transition ${
            dirty ? "border-amber-200" : "border-slate-200"
          }`}
        >
          <p role="status" className={`flex min-w-0 flex-1 items-center gap-2 text-sm ${status.tone}`}>
            {status.icon ? <status.icon className="h-5 w-5 flex-none" /> : <span className={`h-2 w-2 flex-none rounded-full ${status.dot}`} />}
            <span className="min-w-0">{status.text}</span>
          </p>
          <div className="ml-auto flex gap-2">
            <button
              disabled={!dirty || saving}
              onClick={() => {
                setPkg(saved);
                setMessage(null);
              }}
              className={ui.btnGhost}
            >
              <ArrowUturnLeftIcon className="h-4 w-4" />
              Undo changes
            </button>
            <button disabled={!canSave} onClick={save} className={ui.btnPrimary} title="Save (Ctrl+S)">
              {saving && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {saving ? "Saving…" : "Save changes"}
              {!saving && <kbd className="hidden rounded bg-white/20 px-1.5 py-0.5 font-sans text-[10px] font-medium sm:inline">Ctrl S</kbd>}
            </button>
          </div>
        </div>
      </div>

      {picker && <PhotoPicker initialPlace={picker.place} onPick={picker.onPick} onClose={() => setPicker(null)} />}
    </div>
  );
}
