import Constants from "expo-constants";
import { Platform } from "react-native";

// QuickCart backend runs on port 8080 on your computer.
//  - Browser: the backend is "localhost".
//  - Expo Go on a phone: Expo already knows your computer's address (it is
//    the one in the QR code, like 192.168.3.13:8082), so reuse it.
//  - Android emulator without Expo's address: 10.0.2.2 reaches the computer.
function findHost(): string {
  if (Platform.OS === "web") {
    return "localhost";
  }

  const expoAddress = Constants.expoConfig?.hostUri; // e.g. "192.168.3.13:8082"
  if (expoAddress) {
    return expoAddress.split(":")[0];
  }

  return "10.0.2.2";
}

export const API_BASE_URL = `http://${findHost()}:8080/api`;
