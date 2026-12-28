/**
 * Route: the group of screens for signed-in people whose sign-up is finished.
 *
 * Layer:   route
 * Links:   AppStack (navigation) shows this group only then. It holds the tab bar (tabs) and screens that open on top
 *          of it, such as facility/[id].
 */
import { Stack } from "expo-router";

export default function SignedInLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }} />;
}
