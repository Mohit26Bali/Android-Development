/**
 * AppStack.tsx: decides which screens exist, depending on whether someone is signed in.
 *
 * Layer:   navigation
 * Uses:    store (the signed-in state), expo-router's <Stack.Protected>
 * Used by: RootLayout.tsx
 * Why:     "protected routes": when nobody is signed in, only the (auth) screens exist; once signed in, only the
 *          (app) screens exist. The router moves the person automatically when the state changes, so signing out
 *          (or an expired login) always lands on the sign-in screen, with no manual redirects.
 *          This is for convenience only. The backend still checks the token on every request.
 */
import { Stack } from "expo-router";

import { useAuth } from "@/store";

export function AppStack() {
  const { session } = useAuth();
  const signedIn = session !== null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
