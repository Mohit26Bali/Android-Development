/**
 * AppStack.tsx: decides which screens exist, depending on who is signed in and how far sign-up got.
 *
 * Layer:   navigation
 * Uses:    store (the signed-in state), screens/LockScreen, expo-router's <Stack.Protected>
 * Used by: RootLayout.tsx
 * Why:     "protected routes": three groups of screens, and only ONE of them exists at a time:
 *            nobody signed in             -> (auth)        sign in, and sign-up step 1
 *            signed in, sign-up unfinished -> (onboarding)  sign-up steps 2 and 3
 *            signed in, sign-up finished   -> (app)         the real app
 *          The router moves the person automatically when the state changes: creating an account opens
 *          step 2, finishing step 3 opens the app, and signing out (or an expired login) always lands on
 *          the sign-in screen, with no manual redirects. This is for convenience only. The backend still
 *          checks the token on every request.
 */
import { Stack } from "expo-router";

import { LockScreen } from "@/screens";
import { useAuth } from "@/store";

export function AppStack() {
  const { session, locked, introSeen } = useAuth();
  const signedOut = session === null && introSeen;
  const showIntro = session === null && !introSeen;
  const finishingSignUp = session !== null && !session.onboardingDone;
  const inApp = session !== null && session.onboardingDone;

  if (locked) return <LockScreen />; // a saved login waits for the fingerprint; no other screen exists meanwhile

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={inApp}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={finishingSignUp}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={showIntro}>
        <Stack.Screen name="(intro)" />
      </Stack.Protected>
      <Stack.Protected guard={signedOut}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
