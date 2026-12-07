import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightStartOnRectangleIcon, ArrowTopRightOnSquareIcon, Squares2X2Icon } from "@heroicons/react/24/outline";
import { isAdmin } from "@/lib/admin/auth";
import { tryGetStorageUsage } from "@/lib/admin/storage";
import { logout } from "./actions";
import { BrandMark, StorageAlert, ui } from "./ui";

export const metadata: Metadata = {
  title: "Admin · Drimooria Travels",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const signedIn = await isAdmin();
  const usage = signedIn ? await tryGetStorageUsage() : null;

  // Signed-out pages (the login screen) draw their own full-screen layout.
  if (!signedIn) return <div className="min-h-screen bg-slate-50 text-slate-900">{children}</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-[1400] border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25">
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-sm font-semibold text-slate-900">Drimooria</span>
              <span className="block text-xs text-slate-500">Admin console</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            <Link href="/admin" className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-900">
              <Squares2X2Icon className="h-4 w-4 text-slate-500" />
              Packages
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link href="/" target="_blank" className={ui.btnGhost}>
              <ArrowTopRightOnSquareIcon className="h-4 w-4" />
              <span className="hidden sm:inline">View website</span>
            </Link>
            <span className="h-6 w-px bg-slate-200" aria-hidden />
            <form action={logout}>
              <button className={ui.btnGhost} title="Sign out">
                <ArrowRightStartOnRectangleIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {usage && (
          <div className="mb-6 empty:hidden">
            <StorageAlert usage={usage} />
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
