import type { MetadataRoute } from "next";
import { getPackages } from "@/lib/packages";
import { getVehicles } from "@/lib/vehicles";
import { SITE_URL } from "@/lib/seo/metadata";

/** Regenerate hourly so new packages appear without a redeploy. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [packages, vehicles] = await Promise.all([getPackages(), getVehicles()]);

  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/packages`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/vehicles`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/customize-trip`, changeFrequency: "monthly", priority: 0.7 },
  ];

  return [
    ...pages,
    ...packages.map((p) => ({
      url: `${SITE_URL}/packages/${p.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
      images: [p.imageUrl],
    })),
    ...vehicles.map((v) => ({
      url: `${SITE_URL}/vehicles/${v.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
