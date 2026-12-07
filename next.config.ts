import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lighthouse "Best Practices" wants source maps for large first-party JS.
  productionBrowserSourceMaps: true,
  // Dynamic pages (package/vehicle details read ?reviewPage=) would otherwise stream
  // <title>/<meta description> after <head> for non-bot user agents, incl. Lighthouse
  // and link-preview scrapers. Always render metadata in <head>.
  htmlLimitedBots: /.*/,
  images: {
    // AVIF first (smallest), WebP fallback.
    formats: ["image/avif", "image/webp"],
    // Optimized images are content-addressed by URL+size, so cache them for 30 days.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "https",
        hostname: "www.gravatar.com",
      },
      {
        protocol: "https",
        hostname: "gravatar.com",
      },
      // Supabase Storage (any project subdomain, e.g. abcdefgh.supabase.co)
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
