// The app's entry point: wires the pieces together.
//   SafeAreaProvider -> keeps content clear of the notch and system bars
//   AuthProvider     -> who is logged in (available to every screen)
//   RootNavigator    -> shows the login screens or the main app
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider } from "./src/context/AuthContext";
import { ToastHost } from "./src/components/feedback/ToastHost";
import { RootNavigator } from "./src/navigation/RootNavigator";

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
        <ToastHost />
        <StatusBar style="dark" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
