import { CircleStackIcon, CurrencyDollarIcon, RectangleStackIcon, TagIcon } from "@heroicons/react/24/outline";
import { requireAdmin } from "@/lib/admin/auth";
import { storageStatus } from "@/lib/admin/format";
import { listPackages } from "@/lib/admin/packages";
import { tryGetStorageUsage } from "@/lib/admin/storage";
import PackageList from "./PackageList";
import { StorageMeter, ui } from "./ui";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  await requireAdmin();
  const [packages, usage] = await Promise.all([listPackages(), tryGetStorageUsage()]);

  const priced = packages.filter((p) => p.price > 0);
  const categories = new Set(packages.map((p) => p.package_type).filter(Boolean)).size;
  const avg = priced.length ? Math.round(priced.reduce((s, p) => s + p.price, 0) / priced.length) : 0;

  const stats = [
    { label: "Packages", value: packages.length, note: "on the website", icon: RectangleStackIcon, tone: "bg-blue-50 text-blue-600" },
    { label: "Categories", value: categories, note: "used for filters", icon: TagIcon, tone: "bg-violet-50 text-violet-600" },
    {
      label: "Average price",
      value: avg ? `$${avg.toLocaleString()}` : "—",
      note: `${packages.length - priced.length} on “Request a Quote”`,
      icon: CurrencyDollarIcon,
      tone: "bg-teal-50 text-teal-600",
    },
  ];

  return (
    <div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Packages</h1>
        <p className="mt-1 text-sm text-slate-500">Choose a package to change its text, price, photos or itinerary.</p>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${ui.card} flex items-center gap-4 p-5`}>
            <span className={`grid h-11 w-11 flex-none place-items-center rounded-xl ${s.tone}`}>
              <s.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <dt className="text-sm text-slate-500">{s.label}</dt>
              <dd className="text-2xl font-semibold tracking-tight text-slate-900">{s.value}</dd>
              <dd className="truncate text-xs text-slate-400">{s.note}</dd>
            </div>
          </div>
        ))}
        <StorageCard usage={usage} />
      </dl>

      <PackageList packages={packages} />
    </div>
  );
}

function StorageCard({ usage }: { usage: Awaited<ReturnType<typeof tryGetStorageUsage>> }) {
  const s = usage && storageStatus(usage);
  const tone = !s || s.level === "ok" ? "bg-sky-50 text-sky-600" : s.level === "warn" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600";
  return (
    <div className={`${ui.card} flex items-center gap-4 p-5`}>
      <span className={`grid h-11 w-11 flex-none place-items-center rounded-xl ${tone}`}>
        <CircleStackIcon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-sm text-slate-500">Photo storage</dt>
        {usage && s ? (
          <>
            <dd className="text-2xl font-semibold tracking-tight text-slate-900">{s.percent}%</dd>
            <dd className="mt-1">
              <StorageMeter usage={usage} compact />
            </dd>
          </>
        ) : (
          <>
            <dd className="text-2xl font-semibold tracking-tight text-slate-900">—</dd>
            <dd className="text-xs text-slate-400">Couldn&apos;t read usage right now</dd>
          </>
        )}
      </div>
    </div>
  );
}
