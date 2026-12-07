import Link from "next/link";
import { notFound } from "next/navigation";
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
      <Link href="/admin" className="text-sm text-[#2563EB] hover:underline">
        ← All packages
      </Link>
      <PackageEditor initial={pkg} packageTypes={types} />
    </div>
  );
}
