"use client";
/* eslint-disable @next/next/no-img-element -- admin thumbnails load straight from Supabase */

import { useMemo, useState } from "react";
import Link from "next/link";
import type { AdminPackageSummary } from "@/lib/admin/types";

export default function PackageList({ packages }: { packages: AdminPackageSummary[] }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? packages.filter((p) => `${p.title} ${p.package_type} ${p.id}`.toLowerCase().includes(s)) : packages;
  }, [packages, q]);

  return (
    <>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by name or category…"
        className="mt-4 w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
      />
      <p className="mt-2 text-xs text-slate-500">
        {shown.length} of {packages.length} packages
      </p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <li key={p.id}>
            <Link
              href={`/admin/packages/${encodeURIComponent(p.id)}`}
              className="flex gap-3 rounded-xl border border-slate-200 bg-white p-2 hover:border-[#2563EB] hover:shadow-sm"
            >
              <img src={p.image_url} alt="" loading="lazy" className="h-20 w-28 flex-none rounded-lg bg-slate-100 object-cover" />
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{p.title}</p>
                <p className="truncate text-xs text-slate-500">{p.package_type}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {p.duration} · {p.price > 0 ? `$${p.price}` : "Request a Quote"}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
