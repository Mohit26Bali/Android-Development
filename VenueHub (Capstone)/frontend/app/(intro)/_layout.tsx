/**
 * Route: the group for the welcome tour, shown once to someone who is signed out and has not seen it.
 *
 * Layer:   route
 * Links:   AppStack (navigation) shows this group only then.
 */
import { Stack } from "expo-router";

export default function IntroLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
