"use client";

import { usePathname } from "next/navigation";

/** Renders its children everywhere except the /admin pages (which have their own header). */
export default function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname?.startsWith("/admin") ? null : <>{children}</>;
}
