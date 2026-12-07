"use client";
/* eslint-disable @next/next/no-img-element -- admin thumbnails load straight from Supabase */

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowsUpDownIcon, CalendarDaysIcon, MagnifyingGlassIcon, PencilSquareIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { AdminPackageSummary } from "@/lib/admin/types";
import { ui } from "./ui";

type Sort = "name" | "price-asc" | "price-desc";

const sorters: Record<Sort, (a: AdminPackageSummary, b: AdminPackageSummary) => number> = {
  name: (a, b) => a.title.localeCompare(b.title),
  // "Request a Quote" (price 0) goes last in both price orders.
  "price-asc": (a, b) => (a.price || Infinity) - (b.price || Infinity),
  "price-desc": (a, b) => b.price - a.price,
};

export default function PackageList({ packages }: { packages: AdminPackageSummary[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("");
  const [sort, setSort] = useState<Sort>("name");

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of packages) if (p.package_type) counts.set(p.package_type, (counts.get(p.package_type) ?? 0) + 1);
    return [...counts].sort((a, b) => a[0].localeCompare(b[0]));
  }, [packages]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return packages
      .filter((p) => !category || p.package_type === category)
      .filter((p) => !s || `${p.title} ${p.package_type} ${p.id}`.toLowerCase().includes(s))
      .sort(sorters[sort]);
  }, [packages, q, category, sort]);

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
      active ? "border-blue-600 bg-blue-600 text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
    }`;

  return (
    <section className="mt-8">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or category…"
            aria-label="Search packages"
            className={`${ui.inputBare} border-slate-200 py-2 text-sm pl-9 pr-9 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10`}
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <XMarkIcon className="h-4 w-4" />
            </button>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-500 sm:ml-auto">
          <ArrowsUpDownIcon className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only">Sort</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className={`${ui.inputBare} w-auto text-sm border-slate-200 py-2 pl-3 pr-8 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10`}
          >
            <option value="name">Name (A–Z)</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </label>
      </div>

      {categories.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button className={chip(!category)} onClick={() => setCategory("")} aria-pressed={!category}>
            All <span className="opacity-70">{packages.length}</span>
          </button>
          {categories.map(([name, count]) => (
            <button key={name} className={chip(category === name)} onClick={() => setCategory(category === name ? "" : name)} aria-pressed={category === name}>
              {name} <span className="opacity-70">{count}</span>
            </button>
          ))}
        </div>
      )}

      <p className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-400">
        Showing {shown.length} of {packages.length} packages
      </p>

      {shown.length === 0 ? (
        <div className={`${ui.card} mt-3 flex flex-col items-center px-6 py-16 text-center`}>
          <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
            <MagnifyingGlassIcon className="h-6 w-6" />
          </span>
          <p className="mt-4 font-medium text-slate-900">No packages match</p>
          <p className="mt-1 text-sm text-slate-500">Try another search word or category.</p>
          <button
            className={`${ui.btnSecondary} mt-5`}
            onClick={() => {
              setQ("");
              setCategory("");
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/packages/${encodeURIComponent(p.id)}`}
                className={`${ui.card} group flex h-full flex-col overflow-hidden outline-none transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/70 focus-visible:ring-4 focus-visible:ring-blue-500/25`}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img src={p.image_url} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  {p.package_type && (
                    <span className={`${ui.badge} absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate bg-white/90 text-slate-700 shadow-sm backdrop-blur`}>
                      {p.package_type}
                    </span>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 opacity-0 transition group-hover:bg-slate-900/30 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow">
                      <PencilSquareIcon className="h-4 w-4" /> Edit package
                    </span>
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="line-clamp-2 font-semibold leading-snug text-slate-900">{p.title}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-sm">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <CalendarDaysIcon className="h-4 w-4" />
                      {p.duration}
                    </span>
                    {p.price > 0 ? (
                      <span className="font-semibold text-slate-900">${p.price.toLocaleString()}</span>
                    ) : (
                      <span className={`${ui.badge} bg-amber-50 text-amber-700 ring-1 ring-amber-200`}>Quote</span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
