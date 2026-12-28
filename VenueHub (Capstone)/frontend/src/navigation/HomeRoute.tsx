/**
 * HomeRoute.tsx: what the first tab ("/") shows: Facilities for a member, a redirect for an administrator.
 *
 * Layer:   navigation
 * Uses:    store (the role), screens/FacilitiesScreen, expo-router's <Redirect>
 * Used by: app/(app)/(tabs)/index.tsx
 * Why:     "/" is where the app opens. An administrator has no Facilities tab, so they are sent to Reservations
 *          instead of landing on a screen their tab bar does not show.
 */
import { Redirect } from "expo-router";

import { FacilitiesScreen } from "@/screens";
import { useAuth } from "@/store";

export function HomeRoute() {
  const { session } = useAuth();
  return session?.role === "ADMIN" ? <Redirect href="/reservations" /> : <FacilitiesScreen />;
}
