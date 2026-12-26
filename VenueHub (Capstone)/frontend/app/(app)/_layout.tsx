/**
 * Route: the group of screens for signed-in people.
 *
 * Layer:   route
 * Links:   AppStack (navigation) shows this group only while signed in. Currently holds index.tsx; the
 *          facility, booking and admin screens are added here as the app grows.
 */
import { Stack } from "expo-router";

export default function SignedInLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
