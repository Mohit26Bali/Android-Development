import type { ImageSourcePropType } from "react-native";

import { photoUrl } from "../services/items";
import { useSession } from "../state/sessionStore";

interface PhotoSource {
  source: ImageSourcePropType | null;
  failed: boolean;
}

/** The server only gives a photo to the desk, so the request carries the sign-in. */
export function usePhotoSource(id: number): PhotoSource {
  const token = useSession((s) => s.token);
  return { source: { uri: photoUrl(id), headers: { Authorization: `Bearer ${token}` } }, failed: false };
}
