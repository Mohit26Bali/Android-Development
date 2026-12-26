/**
 * RootLayout.tsx: the outermost layer of the app: fonts, splash screen, sign-in state, screens.
 *
 * Layer:   navigation
 * Uses:    theme/fonts (the font files), store (AuthProvider, useAuth), AppStack, expo-splash-screen, expo-font
 * Used by: app/_layout.tsx (the root route file re-exports this)
 * Why:     the app must not show a screen until two things are ready: the fonts, and the answer to "is there a
 *          saved login?". The native splash screen stays up until both are done, so the person never sees
 *          unstyled text or a flash of the sign-in screen while signed in.
 */
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { AuthProvider, useAuth } from "@/store";
import { FONT_FILES } from "@/theme/fonts";
import { AppStack } from "./AppStack";

// Keep the splash screen up until we say otherwise (see `Gate` below).
void SplashScreen.preventAutoHideAsync();

/** Waits for fonts and the saved login, then hides the splash screen and shows the screens. */
function Gate({ fontsReady }: { fontsReady: boolean }) {
  const { loading } = useAuth();
  const ready = fontsReady && !loading;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  return ready ? <AppStack /> : null;
}

export function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      {/* If a font fails to load, carry on with the system font rather than blocking the app. */}
      <Gate fontsReady={fontsLoaded || fontError !== null} />
    </AuthProvider>
  );
}
