/**
 * Route: the group of screens for signed-in people who have not finished sign-up (steps 2 and 3).
 *
 * Layer:   route
 * Links:   AppStack (navigation) shows this group only while the session says onboardingDone is false.
 * Why:     it starts at "contact" (step 2). Step 3 ("interests") is pushed on top, so Back returns to step 2.
 */
import { Stack } from "expo-router";

export const unstable_settings = { initialRouteName: "contact" };

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
