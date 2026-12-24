import { Archivo_400Regular } from "@expo-google-fonts/archivo/400Regular";
import { Archivo_600SemiBold } from "@expo-google-fonts/archivo/600SemiBold";
import { Archivo_800ExtraBold } from "@expo-google-fonts/archivo/800ExtraBold";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { focusManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useWeighSender } from "./src/hooks/useWeighSender";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { persistOptions, queryClient } from "./src/services/queryClient";
import { useSession } from "./src/state/sessionStore";

void SplashScreen.preventAutoHideAsync();

export default function App() {
  const [loaded, error] = useFonts({ Archivo_400Regular, Archivo_600SemiBold, Archivo_800ExtraBold, ...MaterialCommunityIcons.font });
  const session = useSession((s) => s.ready);
  const ready = (loaded || error !== null) && session; // without the font the app still works in the phone's own

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // Stop asking the server while the app is in the background
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));
    return () => sub.remove();
  }, []);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <BackgroundWork />
        <RootNavigator />
        <StatusBar style="auto" />
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}

/** Work that needs no screen. A component of its own, because it needs the provider above it. */
function BackgroundWork() {
  useWeighSender();
  return null;
}
