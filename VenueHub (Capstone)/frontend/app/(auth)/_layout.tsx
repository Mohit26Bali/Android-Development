/**
 * Route: the group of screens for people who are NOT signed in.
 *
 * Layer:   route
 * Links:   AppStack (navigation) shows this group only while signed out. Currently holds login.tsx.
 * Why:     the folder name in brackets "(auth)" groups screens without adding to the address, so the sign-in
 *          screen is simply "/login".
 */
import { Stack } from "expo-router";

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
