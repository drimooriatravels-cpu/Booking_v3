import { Suspense } from "react";
import { getPackages, toPackageSummary } from "@/lib/packages";
import { getPackageReviewCounts } from "@/lib/reviews";
import PackagesPageClient, { PackagesPageStatic } from "@/components/Packages/PackagesPageClient";

// Re-read packages from Supabase every 5 minutes, so data changes show without a redeploy.
export const revalidate = 300;

export default async function PackagesPage() {
  const packages = await getPackages();
  const reviewCounts = await getPackageReviewCounts(packages.map((p) => p.id));
  const props = { initialPackages: packages.map(toPackageSummary), reviewCounts };
  return (
    <Suspense fallback={<PackagesPageStatic {...props} />}>
      <PackagesPageClient {...props} />
    </Suspense>
  );
}
