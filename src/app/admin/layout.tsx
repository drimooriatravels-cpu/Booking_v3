import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/admin/auth";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: "Admin · Drimooria Travels",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const signedIn = await isAdmin();
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/admin" className="font-semibold text-slate-900">
            Drimooria <span className="text-[#2563EB]">Admin</span>
          </Link>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/" target="_blank" className="text-slate-600 hover:text-slate-900">
              View website ↗
            </Link>
            {signedIn && (
              <form action={logout}>
                <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-100">Sign out</button>
              </form>
            )}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </div>
  );
}
