import { isAdmin } from "@/lib/admin/auth";
import { getStorageUsage } from "@/lib/admin/storage";

/** GET -> StorageUsage: how much Supabase Storage space is used and the limit. */
export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: "Please sign in again." }, { status: 401 });
  try {
    return Response.json(await getStorageUsage());
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Could not read storage usage." }, { status: 500 });
  }
}
