import { isAdmin } from "@/lib/admin/auth";
import { isValidPlaceName, listPlacePhotos, listPlaces, uploadPhoto } from "@/lib/admin/packages";
import { tryGetStorageUsage } from "@/lib/admin/storage";

/**
 * Admin photo library (package-images/Packages/Places).
 *   GET                  -> { places: string[] }
 *   GET ?place=Sigiriya  -> { photos: LibraryPhoto[] }
 *   POST form(place, file) -> { photo: LibraryPhoto, usage: StorageUsage | null }
 *     (refused when the photo would not fit in the storage space left)
 */

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function GET(req: Request) {
  if (!(await isAdmin())) return fail(401, "Please sign in again.");
  const place = new URL(req.url).searchParams.get("place");
  try {
    if (!place) return Response.json({ places: await listPlaces() });
    if (!isValidPlaceName(place)) return fail(400, "Unknown place.");
    return Response.json({ photos: await listPlacePhotos(place) });
  } catch (err) {
    return fail(500, err instanceof Error ? err.message : "Could not load photos.");
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return fail(401, "Please sign in again.");
  const form = await req.formData().catch(() => null);
  const place = String(form?.get("place") ?? "").trim();
  const file = form?.get("file");
  if (!isValidPlaceName(place)) return fail(400, "Choose a place, or type a place name using letters only.");
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a photo to upload.");
  try {
    const photo = await uploadPhoto(place, file);
    return Response.json({ photo, usage: await tryGetStorageUsage() });
  } catch (err) {
    return fail(400, err instanceof Error ? err.message : "Upload failed.");
  }
}
