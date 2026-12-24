// Where a donation's picture comes from. Only a real photo added by the donor is ever shown:
// no stock pictures, so the photo is always the food it says it is.
import { API_URL } from "../services/config";

/** The address to load a photo from, or null when the donation has none. A local file (the form preview) is used as it is. */
export function photoUri(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  return photoUrl.startsWith("/") ? `${API_URL}${photoUrl}` : photoUrl;
}
