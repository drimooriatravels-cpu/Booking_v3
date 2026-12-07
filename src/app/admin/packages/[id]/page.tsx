import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "@heroicons/react/20/solid";
import { requireAdmin } from "@/lib/admin/auth";
import { getAdminPackage, listPackageTypes } from "@/lib/admin/packages";
import PackageEditor from "./PackageEditor";

export const dynamic = "force-dynamic";

export default async function AdminPackagePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [pkg, types] = await Promise.all([getAdminPackage(decodeURIComponent(id)), listPackageTypes()]);
  if (!pkg) notFound();
  return (
    <div>
      <Link href="/admin" className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-slate-500 outline-none hover:text-slate-900 focus-visible:ring-4 focus-visible:ring-blue-500/25">
        <ChevronLeftIcon className="h-4 w-4" />
        All packages
      </Link>
      <PackageEditor initial={pkg} packageTypes={types} />
    </div>
  );
}
