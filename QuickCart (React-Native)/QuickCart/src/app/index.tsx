import { useEffect } from "react";

import { ActivityIndicator, View } from "react-native";

import { router } from "expo-router";

import { isBiometricEnabled } from "../services/biometricPreference";
import { authenticateWithBiometrics } from "../services/biometricService";
import { getToken } from "../services/tokenService";
import { useTheme } from "../theme";

// The first screen when QuickCart opens. It only decides where to go next:
//   - not logged in                      -> Login
//   - logged in, biometric unlock is ON  -> ask for the fingerprint:
//                                            success -> Products
//                                            failed or cancelled -> the Locked screen
//   - logged in, biometric unlock is OFF -> Login, as before
export default function Index() {
  const theme = useTheme();
  useEffect(() => {
    // If the screen is closed while we wait, do not navigate afterwards
    let active = true;

    async function decide() {
      try {
        const token = await getToken();
        const biometricOn = token ? await isBiometricEnabled() : false;

        if (!active) return;

        if (!token || !biometricOn) {
          router.replace("/login" as never);
          return;
        }

        const unlocked = await authenticateWithBiometrics();

        if (!active) return;

        router.replace((unlocked ? "/products" : "/biometric-unlock") as never);
      } catch (error) {
        console.log("Startup check error:", error);
        if (active) router.replace("/login" as never);
      }
    }

    decide();

    return () => {
      active = false;
    };
  }, []);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: theme.bg,
      }}
    >
      <ActivityIndicator size="large" color="#00796b" />
    </View>
  );
}
