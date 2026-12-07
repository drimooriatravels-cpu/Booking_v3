import { requireAdmin } from "@/lib/admin/auth";
import { listPackages } from "@/lib/admin/packages";
import PackageList from "./PackageList";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  await requireAdmin();
  const packages = await listPackages();
  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">Packages</h1>
      <p className="mt-1 text-sm text-slate-600">Choose a package to change its text, price, photos or itinerary.</p>
      <PackageList packages={packages} />
    </div>
  );
}
