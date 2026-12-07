"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireAdmin, startSession } from "@/lib/admin/auth";
import { savePackage } from "@/lib/admin/packages";
import type { AdminPackage, SaveResult } from "@/lib/admin/types";

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  const ok = await startSession(String(form.get("password") ?? ""));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 1000)); // slow down password guessing
    return "Wrong password.";
  }
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}

export async function savePackageAction(pkg: AdminPackage): Promise<SaveResult> {
  await requireAdmin();
  try {
    await savePackage(pkg);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Saving failed." };
  }
  // Show the change on the website straight away instead of after the 5-minute refresh.
  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath(`/packages/${pkg.id}`);
  revalidatePath("/admin");
  return { ok: true };
}
