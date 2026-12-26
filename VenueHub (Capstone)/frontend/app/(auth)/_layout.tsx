/**
 * Route: the group of screens for people who are NOT signed in.
 *
 * Layer:   route
 * Links:   AppStack (navigation) shows this group only while signed out. Holds login.tsx and sign-up.tsx.
 * Why:     the folder name in brackets "(auth)" groups screens without adding to the address, so the sign-in
 *          screen is simply "/login". `initialRouteName` makes sign-in the first screen.
 */
import { Stack } from "expo-router";

export const unstable_settings = { initialRouteName: "login" };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
