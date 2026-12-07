"use client";
/* eslint-disable @next/next/no-img-element -- admin thumbnails load straight from Supabase */

import { useEffect, useState } from "react";
import type { AdminDay, AdminPackage } from "@/lib/admin/types";
import { savePackageAction } from "../../actions";
import PhotoPicker from "./PhotoPicker";

type PickerTarget = { place?: string; onPick: (url: string) => void };

const input =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20";
const smallBtn = "rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40";

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

/** A list of short texts edited as one item per line. */
function LinesField({ label, hint, value, onChange, rows = 4 }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void; rows?: number }) {
  return (
    <Field label={label} hint={hint ?? "One item per line."}>
      <textarea className={input} rows={rows} value={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />
    </Field>
  );
}

function Section({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {intro && <p className="mt-0.5 text-sm text-slate-500">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function PackageEditor({ initial, packageTypes }: { initial: AdminPackage; packageTypes: string[] }) {
  const [pkg, setPkg] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(pkg) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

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

  return (
    <div className="pb-28">
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-slate-900">{saved.title}</h1>
          <a href={`/packages/${encodeURIComponent(pkg.id)}`} target="_blank" className="text-sm text-[#2563EB] hover:underline">
            Open on the website ↗
          </a>
        </div>
      </div>

      {/* ---------- Details ---------- */}
      <Section title="Details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" hint="Shown on the package card and the browser tab.">
            <input className={input} value={pkg.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Category" hint="Pick an existing category so the website filters stay tidy.">
            <input className={input} list="package-types" value={pkg.package_type} onChange={(e) => set("package_type", e.target.value)} />
            <datalist id="package-types">
              {packageTypes.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Field>
          <Field label="Duration" hint="Keep this style: 5 Days / 4 Nights">
            <input className={input} value={pkg.duration} onChange={(e) => set("duration", e.target.value)} />
          </Field>
          <Field label="Price (USD per person)" hint="0 shows “Request a Quote”.">
            <input
              className={input}
              type="number"
              min={0}
              step={1}
              value={Number.isFinite(pkg.price) ? pkg.price : 0}
              onChange={(e) => set("price", e.target.value === "" ? 0 : Number(e.target.value))}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Description" hint="The overview paragraph at the top of the package page.">
            <textarea className={input} rows={5} value={pkg.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <LinesField label="Highlights" value={pkg.highlights} onChange={(v) => set("highlights", v)} rows={6} />
          <LinesField label="Best for" hint="Who the tour suits, one per line." value={pkg.best_for} onChange={(v) => set("best_for", v)} rows={6} />
        </div>
        <p className="mt-4 text-sm text-slate-600">
          <span className="font-medium text-slate-700">Route:</span> {pkg.destinations.join(" → ")}
          <span className="block text-xs text-slate-500">The route drives the map, so it can&apos;t be changed here. Ask the site owner.</span>
        </p>
      </Section>

      {/* ---------- Photos ---------- */}
      <Section title="Photos" intro="The cover appears on the package card. The gallery is the photo grid at the top of the package page; the first photo is shown large.">
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="text-sm font-medium text-slate-700">Cover photo</p>
            <img src={pkg.image_url} alt="" className="mt-1 h-36 w-56 rounded-lg bg-slate-100 object-cover ring-1 ring-slate-200" />
            <button className={`${smallBtn} mt-2`} onClick={() => setPicker({ place: mainPlace, onPick: (url) => set("image_url", url) })}>
              Change cover
            </button>
          </div>
        </div>

        <p className="mt-6 text-sm font-medium text-slate-700">Gallery ({pkg.gallery_urls.length} photos)</p>
        <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {pkg.gallery_urls.map((url, i) => (
            <li key={`${url}-${i}`} className="rounded-lg border border-slate-200 p-1.5">
              <div className="relative">
                <img src={url} alt="" loading="lazy" className="aspect-[3/2] w-full rounded-md bg-slate-100 object-cover" />
                <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white">{i === 0 ? "1 · large" : i + 1}</span>
                {url === pkg.image_url && <span className="absolute right-1 top-1 rounded bg-[#2563EB] px-1.5 text-xs text-white">cover</span>}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <button className={smallBtn} disabled={i === 0} onClick={() => set("gallery_urls", move(pkg.gallery_urls, i, i - 1))} aria-label="Move left">
                  ←
                </button>
                <button
                  className={smallBtn}
                  disabled={i === pkg.gallery_urls.length - 1}
                  onClick={() => set("gallery_urls", move(pkg.gallery_urls, i, i + 1))}
                  aria-label="Move right"
                >
                  →
                </button>
                <button
                  className={smallBtn}
                  onClick={() => setPicker({ place: mainPlace, onPick: (u) => set("gallery_urls", pkg.gallery_urls.map((x, j) => (j === i ? u : x))) })}
                >
                  Replace
                </button>
                {url !== pkg.image_url && (
                  <button className={smallBtn} onClick={() => set("image_url", url)}>
                    Use as cover
                  </button>
                )}
                <button
                  className={`${smallBtn} text-red-600`}
                  disabled={pkg.gallery_urls.length <= 1}
                  onClick={() => set("gallery_urls", pkg.gallery_urls.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
          <li>
            <button
              onClick={() => setPicker({ place: mainPlace, onPick: (u) => setPkg((p) => ({ ...p, gallery_urls: [...p.gallery_urls, u] })) })}
              className="flex aspect-[3/2] w-full items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              + Add photo
            </button>
          </li>
        </ul>
      </Section>

      {/* ---------- Itinerary ---------- */}
      <Section title="Day-by-day itinerary" intro="Open a day to change its text and photos.">
        <div className="space-y-3">
          {pkg.route_days.map((d, i) => (
            <details key={d.day} className="rounded-xl border border-slate-200 open:bg-slate-50/50">
              <summary className="flex cursor-pointer items-center gap-3 p-3">
                <img src={d.image_url} alt="" loading="lazy" className="h-12 w-16 flex-none rounded-md bg-slate-100 object-cover" />
                <span className="font-medium text-slate-900">
                  Day {d.day_to ? `${d.day}–${d.day_to}` : d.day}: {d.name || "(no title)"}
                </span>
              </summary>
              <div className="border-t border-slate-200 p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Day title">
                    <input className={input} value={d.name} onChange={(e) => setDay(i, { name: e.target.value })} />
                  </Field>
                  <Field label="Overnight in" hint="Town shown under the title. Empty on the departure day.">
                    <input className={input} value={d.overnight} onChange={(e) => setDay(i, { overnight: e.target.value })} />
                  </Field>
                  <Field label="Accommodation">
                    <input className={input} value={d.accommodation} onChange={(e) => setDay(i, { accommodation: e.target.value })} />
                  </Field>
                  <Field label="Meal plan">
                    <input className={input} value={d.meal_plan} onChange={(e) => setDay(i, { meal_plan: e.target.value })} />
                  </Field>
                  <Field label="Transport">
                    <input className={input} value={d.transport_mode} onChange={(e) => setDay(i, { transport_mode: e.target.value })} />
                  </Field>
                  <Field label="Travel time">
                    <input className={input} value={d.travel_time} onChange={(e) => setDay(i, { travel_time: e.target.value })} />
                  </Field>
                </div>
                <div className="mt-4">
                  <Field label="Description">
                    <textarea className={input} rows={5} value={d.description} onChange={(e) => setDay(i, { description: e.target.value })} />
                  </Field>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <LinesField label="Activities" value={d.activities} onChange={(v) => setDay(i, { activities: v })} rows={5} />
                  <LinesField label="Highlights of the day" value={d.highlights} onChange={(v) => setDay(i, { highlights: v })} rows={5} />
                </div>

                <div className="mt-5">
                  <p className="text-sm font-medium text-slate-700">Main photo</p>
                  <img src={d.image_url} alt="" loading="lazy" className="mt-1 h-32 w-48 rounded-lg bg-slate-100 object-cover ring-1 ring-slate-200" />
                  <button
                    className={`${smallBtn} mt-2`}
                    onClick={() => setPicker({ place: d.overnight || mainPlace, onPick: (u) => setDay(i, { image_url: u }) })}
                  >
                    Change main photo
                  </button>
                </div>

                <p className="mt-5 text-sm font-medium text-slate-700">Extra photos ({d.gallery.length})</p>
                <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {d.gallery.map((g, j) => (
                    <li key={`${g.url}-${j}`} className="rounded-lg border border-slate-200 bg-white p-1.5">
                      <img src={g.url} alt="" loading="lazy" className="aspect-[3/2] w-full rounded-md bg-slate-100 object-cover" />
                      <input
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                        placeholder="Caption, e.g. Sigiriya Rock"
                        value={g.caption}
                        onChange={(e) => setDay(i, { gallery: d.gallery.map((x, k) => (k === j ? { ...x, caption: e.target.value } : x)) })}
                      />
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <button className={smallBtn} disabled={j === 0} onClick={() => setDay(i, { gallery: move(d.gallery, j, j - 1) })} aria-label="Move left">
                          ←
                        </button>
                        <button
                          className={smallBtn}
                          disabled={j === d.gallery.length - 1}
                          onClick={() => setDay(i, { gallery: move(d.gallery, j, j + 1) })}
                          aria-label="Move right"
                        >
                          →
                        </button>
                        <button className={`${smallBtn} text-red-600`} onClick={() => setDay(i, { gallery: d.gallery.filter((_, k) => k !== j) })}>
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                  <li>
                    <button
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
                      className="flex aspect-[3/2] w-full items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:border-[#2563EB] hover:text-[#2563EB]"
                    >
                      + Add photo
                    </button>
                  </li>
                </ul>
              </div>
            </details>
          ))}
          {pkg.route_days.length === 0 && <p className="text-sm text-slate-500">This package has no itinerary days.</p>}
        </div>
      </Section>

      {/* ---------- Save bar ---------- */}
      <div className="fixed inset-x-0 bottom-0 z-[1500] border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          {message ? (
            <p className={`text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</p>
          ) : (
            <p className="text-sm text-slate-500">{dirty ? "You have unsaved changes." : "No changes yet."}</p>
          )}
          <div className="ml-auto flex gap-2">
            <button
              disabled={!dirty || saving}
              onClick={() => {
                setPkg(saved);
                setMessage(null);
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              Undo changes
            </button>
            <button
              disabled={!dirty || saving}
              onClick={save}
              className="rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-40"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>

      {picker && <PhotoPicker initialPlace={picker.place} onPick={picker.onPick} onClose={() => setPicker(null)} />}
    </div>
  );
}
