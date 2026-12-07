import { redirect } from "next/navigation";
import { isAdmin, isAdminConfigured } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-slate-900">Sign in</h1>
      <p className="mt-1 text-sm text-slate-600">Manage tour packages and their photos.</p>
      {isAdminConfigured() ? (
        <LoginForm />
      ) : (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          The admin area is switched off. Set <code>ADMIN_PASSWORD</code> (at least 8 characters) in the environment variables and restart the site.
        </p>
      )}
    </div>
  );
}
