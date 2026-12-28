/**
 * art.ts: the full-colour pictures for empty states and moments (booked, paid, locked).
 *
 * Layer:   component support (data only)
 * Used by: EmptyState (the empty and error screens)
 * Why:     one place that names each picture file, so a screen says `illustration="upcoming"` and never a path. They are
 *          640 px wide PNGs (about 35 KB each) on the app's own ivory, cropped from the five generated sheets in
 *          assets/art. The older plan drawings (court, hall, meeting-room) still work as facility fallbacks.
 */
import { ImageSourcePropType } from "react-native";

export const ART = {
  upcoming: require("../../../assets/art/upcoming.png"),
  past: require("../../../assets/art/past.png"),
  search: require("../../../assets/art/search.png"),
  notifications: require("../../../assets/art/notifications.png"),
  facilities: require("../../../assets/art/facilities.png"),
  offline: require("../../../assets/art/offline.png"),
  "admin-desk": require("../../../assets/art/admin-desk.png"),
  "admin-blocks": require("../../../assets/art/admin-blocks.png"),
  "admin-tags": require("../../../assets/art/admin-tags.png"),
  booked: require("../../../assets/art/booked.png"),
  paid: require("../../../assets/art/paid.png"),
  locked: require("../../../assets/art/locked.png"),
  "onboard-place": require("../../../assets/art/onboard-place.png"),
  "onboard-time": require("../../../assets/art/onboard-time.png"),
  "onboard-held": require("../../../assets/art/onboard-held.png"),
} as const satisfies Record<string, ImageSourcePropType>;

export type ArtName = keyof typeof ART;

export function isArt(name: string): name is ArtName {
  return name in ART;
}
