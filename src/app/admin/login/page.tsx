import { redirect } from "next/navigation";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { isAdmin, isAdminConfigured } from "@/lib/admin/auth";
import { BrandMark, ui } from "../ui";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      {/* soft brand glow */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[880px] -translate-x-1/2 rounded-full bg-linear-to-r from-blue-200/60 via-sky-100/50 to-teal-200/60 blur-3xl" />

      <div className="relative w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="h-12 w-12 text-xl" />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h1>
          <p className="mt-1.5 text-sm text-slate-500">Sign in to manage Drimooria tour packages and photos.</p>
        </div>

        <div className={`${ui.card} mt-8 p-6 shadow-lg shadow-slate-200/60`}>
          {isAdminConfigured() ? (
            <LoginForm />
          ) : (
            <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <ExclamationTriangleIcon className="h-5 w-5 flex-none text-amber-500" />
              <p>
                The admin area is switched off. Set <code className="rounded bg-amber-100 px-1 font-mono text-xs">ADMIN_PASSWORD</code> (at least 8
                characters) in the environment variables and restart the site.
              </p>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">Drimooria Travels · Admin console</p>
      </div>
    </div>
  );
}
